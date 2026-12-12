package pl.banalna.media;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.BufferedInputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.FileTime;
import java.util.Iterator;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.drew.imaging.ImageMetadataReader;
import com.drew.imaging.ImageProcessingException;
import com.drew.metadata.Metadata;
import com.drew.metadata.MetadataException;
import com.drew.metadata.exif.ExifIFD0Directory;
import com.luciad.imageio.webp.WebPWriteParam;

@Service
public class ImageVariantService {

    private static final Logger LOGGER = LoggerFactory.getLogger(ImageVariantService.class);
    private static final long MAX_IMAGE_PIXELS = 20_000_000L;
    private static final float WEBP_QUALITY = 0.82f;
    private static final Pattern UPLOADED_IMAGE_FILENAME = Pattern.compile(
            "([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\\.(jpg|png|gif|webp)");
    private static final Pattern VARIANT_FILENAME = Pattern.compile(
            "([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(card|content)\\.webp");

    private final Path uploadDirectory;
    private final Path optimizedDirectory;

    public ImageVariantService(@Value("${app.upload-dir:uploads}") String uploadDirectory) {
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
        this.optimizedDirectory = this.uploadDirectory.resolve("optimized");
    }

    public Path getVariant(String fileName, String variantName) {
        Variant variant = Variant.fromName(variantName);
        if (variant == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid image variant.");
        }

        Matcher matcher = UPLOADED_IMAGE_FILENAME.matcher(fileName == null ? "" : fileName);
        if (!matcher.matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid uploaded image name.");
        }

        Path source = uploadDirectory.resolve(fileName).normalize();
        if (!source.getParent().equals(uploadDirectory)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid upload path.");
        }
        if (!Files.isRegularFile(source, LinkOption.NOFOLLOW_LINKS)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Uploaded image was not found.");
        }
        if (matcher.group(2).equals("gif")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Animated images are served without conversion.");
        }

        String variantFileName = matcher.group(1) + "-" + variant.name().toLowerCase(Locale.ROOT) + ".webp";
        Path destination = optimizedDirectory.resolve(variantFileName).normalize();
        if (!destination.getParent().equals(optimizedDirectory)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid optimized image path.");
        }

        try {
            FileTime sourceModified = Files.getLastModifiedTime(source, LinkOption.NOFOLLOW_LINKS);
            if (isUpToDate(destination, sourceModified)) return destination;

            if (matcher.group(2).equals("webp") && isAnimatedWebp(source)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Animated images are served without conversion.");
            }

            BufferedImage image = readImage(source);
            image = applyExifOrientation(source, image);
            BufferedImage resized = resizeToSize(image, variant.maxDimension());

            Files.createDirectories(optimizedDirectory);
            Path temporaryFile = Files.createTempFile(optimizedDirectory, "variant-", ".webp");
            try {
                writeWebp(resized, temporaryFile);
                Files.setLastModifiedTime(temporaryFile, sourceModified);
                moveAtomically(temporaryFile, destination);
            } finally {
                Files.deleteIfExists(temporaryFile);
            }
            return destination;
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (IOException exception) {
            LOGGER.warn("Could not create {} WebP variant for uploaded image {}.", variantName, fileName, exception);
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Could not optimize uploaded image.",
                    exception);
        }
    }

    public void deleteVariants(String fileName) throws IOException {
        Matcher matcher = UPLOADED_IMAGE_FILENAME.matcher(fileName == null ? "" : fileName);
        if (!matcher.matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid uploaded image name.");
        }

        String imageId = matcher.group(1);
        Files.deleteIfExists(optimizedDirectory.resolve(imageId + "-thumbnail.webp"));
        Files.deleteIfExists(optimizedDirectory.resolve(imageId + "-card.webp"));
        Files.deleteIfExists(optimizedDirectory.resolve(imageId + "-content.webp"));
    }

    private boolean isUpToDate(Path variant, FileTime sourceModified) throws IOException {
        return Files.isRegularFile(variant, LinkOption.NOFOLLOW_LINKS)
                && Files.getLastModifiedTime(variant, LinkOption.NOFOLLOW_LINKS).compareTo(sourceModified) >= 0;
    }

    private BufferedImage readImage(Path source) throws IOException {
        try (ImageInputStream input = ImageIO.createImageInputStream(source.toFile())) {
            if (input == null) throw new IOException("Could not open uploaded image.");
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new IOException("No reader is available for the uploaded image.");

            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || (long) width * height > MAX_IMAGE_PIXELS) {
                    throw new ResponseStatusException(
                            HttpStatus.UNPROCESSABLE_ENTITY,
                            "Image is too large to optimize safely.");
                }

                BufferedImage image = reader.read(0);
                if (image == null) throw new IOException("Could not decode uploaded image.");
                return image;
            } finally {
                reader.dispose();
            }
        }
    }

    private BufferedImage applyExifOrientation(Path source, BufferedImage image) throws IOException {
        try {
            Metadata metadata = ImageMetadataReader.readMetadata(source.toFile());
            ExifIFD0Directory directory = metadata.getFirstDirectoryOfType(ExifIFD0Directory.class);
            if (directory == null || !directory.containsTag(ExifIFD0Directory.TAG_ORIENTATION)) return image;

            int orientation = directory.getInt(ExifIFD0Directory.TAG_ORIENTATION);
            int width = image.getWidth();
            int height = image.getHeight();
            AffineTransform transform = switch (orientation) {
                case 2 -> new AffineTransform(-1, 0, 0, 1, width, 0);
                case 3 -> new AffineTransform(-1, 0, 0, -1, width, height);
                case 4 -> new AffineTransform(1, 0, 0, -1, 0, height);
                case 5 -> new AffineTransform(0, 1, 1, 0, 0, 0);
                case 6 -> new AffineTransform(0, 1, -1, 0, height, 0);
                case 7 -> new AffineTransform(0, -1, -1, 0, height, width);
                case 8 -> new AffineTransform(0, -1, 1, 0, 0, width);
                default -> null;
            };
            if (transform == null) return image;

            boolean swapDimensions = orientation >= 5;
            int outputWidth = swapDimensions ? height : width;
            int outputHeight = swapDimensions ? width : height;
            int imageType = image.getColorModel().hasAlpha()
                    ? BufferedImage.TYPE_INT_ARGB
                    : BufferedImage.TYPE_INT_RGB;
            BufferedImage oriented = new BufferedImage(outputWidth, outputHeight, imageType);
            Graphics2D graphics = oriented.createGraphics();
            try {
                graphics.drawImage(image, transform, null);
            } finally {
                graphics.dispose();
            }
            return oriented;
        } catch (ImageProcessingException | MetadataException exception) {
            throw new IOException("Could not read uploaded image metadata.", exception);
        }
    }

    private BufferedImage resizeToSize(BufferedImage image, int maxDimension) {
        int sourceWidth = image.getWidth();
        int sourceHeight = image.getHeight();
        int sourceMaxDimension = Math.max(sourceWidth, sourceHeight);
        if (sourceMaxDimension <= maxDimension) return image;

        double scale = (double) maxDimension / sourceMaxDimension;
        int width = Math.max(1, (int) Math.round(sourceWidth * scale));
        int height = Math.max(1, (int) Math.round(sourceHeight * scale));
        int imageType = image.getColorModel().hasAlpha()
                ? BufferedImage.TYPE_INT_ARGB
                : BufferedImage.TYPE_INT_RGB;
        BufferedImage resized = new BufferedImage(width, height, imageType);
        Graphics2D graphics = resized.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            graphics.drawImage(image, 0, 0, width, height, null);
        } finally {
            graphics.dispose();
        }
        return resized;
    }

    private boolean isAnimatedWebp(Path source) throws IOException {
        long remaining = Files.size(source) - 12;
        if (remaining < 0) return false;

        try (DataInputStream input = new DataInputStream(new BufferedInputStream(Files.newInputStream(source)))) {
            if (!readAscii(input, 4).equals("RIFF")) return false;
            input.skipNBytes(4);
            if (!readAscii(input, 4).equals("WEBP")) return false;

            while (remaining >= 8) {
                String chunkName = readAscii(input, 4);
                long chunkSize = Integer.toUnsignedLong(Integer.reverseBytes(input.readInt()));
                remaining -= 8;
                if (chunkName.equals("ANIM") || chunkName.equals("ANMF")) return true;

                long paddedChunkSize = chunkSize + (chunkSize & 1);
                if (paddedChunkSize > remaining) return false;
                input.skipNBytes(paddedChunkSize);
                remaining -= paddedChunkSize;
            }
            return false;
        }
    }

    private String readAscii(DataInputStream input, int length) throws IOException {
        byte[] bytes = input.readNBytes(length);
        if (bytes.length != length) return "";
        return new String(bytes, StandardCharsets.US_ASCII);
    }

    private void writeWebp(BufferedImage image, Path destination) throws IOException {
        Iterator<ImageWriter> writers = ImageIO.getImageWritersByMIMEType("image/webp");
        if (!writers.hasNext()) throw new IOException("No WebP encoder is available.");

        ImageWriter writer = writers.next();
        try (ImageOutputStream output = ImageIO.createImageOutputStream(destination.toFile())) {
            if (output == null) throw new IOException("Could not create optimized image output.");
            writer.setOutput(output);
            WebPWriteParam parameters = new WebPWriteParam(writer.getLocale());
            parameters.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            parameters.setCompressionType(parameters.getCompressionTypes()[WebPWriteParam.LOSSY_COMPRESSION]);
            parameters.setCompressionQuality(WEBP_QUALITY);
            writer.write(null, new IIOImage(image, null, null), parameters);
        } finally {
            writer.dispose();
        }
    }

    private void moveAtomically(Path source, Path destination) throws IOException {
        try {
            Files.move(
                    source,
                    destination,
                    StandardCopyOption.ATOMIC_MOVE,
                    StandardCopyOption.REPLACE_EXISTING);
        } catch (AtomicMoveNotSupportedException exception) {
            Files.move(source, destination, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private enum Variant {
        THUMBNAIL(480),
        CARD(800),
        CONTENT(1440);

        private final int maxDimension;

        Variant(int maxDimension) {
            this.maxDimension = maxDimension;
        }

        private int maxDimension() {
            return maxDimension;
        }

        private static Variant fromName(String name) {
            if (name == null) return null;
            return switch (name) {
                case "thumbnail" -> THUMBNAIL;
                case "card" -> CARD;
                case "content" -> CONTENT;
                default -> null;
            };
        }
    }
}
