package pl.banalna.media;

import java.util.concurrent.TimeUnit;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ImageVariantController {

    private final ImageVariantService imageVariantService;

    public ImageVariantController(ImageVariantService imageVariantService) {
        this.imageVariantService = imageVariantService;
    }

    @GetMapping("/uploads/optimized/{fileName}")
    public ResponseEntity<Resource> getOptimizedImage(
            @PathVariable String fileName,
            @RequestParam("variant") String variant) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("image/webp"))
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePublic())
                .body(new FileSystemResource(imageVariantService.getVariant(fileName, variant)));
    }
}
