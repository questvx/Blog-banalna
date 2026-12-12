package pl.banalna.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import javax.imageio.ImageIO;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class ImageVariantServiceTest {

    @TempDir
    Path uploadDirectory;

    @Test
    void createsSmallerWebpVariantsWithoutChangingTheOriginal() throws IOException {
        String fileName = "00000000-0000-0000-0000-000000000001.png";
        Path original = uploadDirectory.resolve(fileName);
        BufferedImage image = new BufferedImage(2000, 1000, BufferedImage.TYPE_INT_RGB);
        image.setRGB(0, 0, Color.ORANGE.getRGB());
        ImageIO.write(image, "png", original.toFile());
        ImageVariantService service = new ImageVariantService(uploadDirectory.toString());

        Path cardVariant = service.getVariant(fileName, "card");
        Path contentVariant = service.getVariant(fileName, "content");
        Path thumbnailVariant = service.getVariant(fileName, "thumbnail");

        assertEquals(uploadDirectory.resolve("optimized").resolve("00000000-0000-0000-0000-000000000001-card.webp"), cardVariant);
        assertEquals(uploadDirectory.resolve("optimized").resolve("00000000-0000-0000-0000-000000000001-content.webp"), contentVariant);
        assertEquals(uploadDirectory.resolve("optimized").resolve("00000000-0000-0000-0000-000000000001-thumbnail.webp"), thumbnailVariant);
        assertEquals(800, ImageIO.read(cardVariant.toFile()).getWidth());
        assertEquals(1440, ImageIO.read(contentVariant.toFile()).getWidth());
        assertEquals(480, ImageIO.read(thumbnailVariant.toFile()).getWidth());
        assertEquals(2000, ImageIO.read(original.toFile()).getWidth());
    }

    @Test
    void doesNotUpscaleSmallImagesAndKeepsVariantsInTheirOwnDirectory() throws IOException {
        String fileName = "00000000-0000-0000-0000-000000000002.png";
        Path original = uploadDirectory.resolve(fileName);
        ImageIO.write(new BufferedImage(320, 180, BufferedImage.TYPE_INT_RGB), "png", original.toFile());

        Path variant = new ImageVariantService(uploadDirectory.toString()).getVariant(fileName, "card");

        assertEquals(320, ImageIO.read(variant.toFile()).getWidth());
        assertTrue(variant.getParent().endsWith("optimized"));
        assertTrue(Files.isRegularFile(original));
    }

    @Test
    void rejectsUnknownVariantsAndKeepsAnimatedImagesUnconverted() throws IOException {
        ImageVariantService service = new ImageVariantService(uploadDirectory.toString());
        String fileName = "00000000-0000-0000-0000-000000000003.gif";
        Files.write(uploadDirectory.resolve(fileName), new byte[] {1});

        ResponseStatusException invalidVariant = assertThrows(
                ResponseStatusException.class,
                () -> service.getVariant(fileName, "large"));
        ResponseStatusException animatedImage = assertThrows(
                ResponseStatusException.class,
                () -> service.getVariant(fileName, "card"));

        assertEquals(HttpStatus.BAD_REQUEST, invalidVariant.getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, animatedImage.getStatusCode());
        assertFalse(Files.exists(uploadDirectory.resolve("optimized")));
    }
}
