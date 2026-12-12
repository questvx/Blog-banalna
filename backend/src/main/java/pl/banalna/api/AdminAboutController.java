package pl.banalna.api;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.banalna.setting.AboutContentRequest;
import pl.banalna.setting.AboutContentResponse;
import pl.banalna.setting.SiteSettingService;

@RestController
@RequestMapping("/api/admin/about")
public class AdminAboutController {

    private final SiteSettingService siteSettingService;

    public AdminAboutController(SiteSettingService siteSettingService) {
        this.siteSettingService = siteSettingService;
    }

    @GetMapping
    public AboutContentResponse getAboutContent() {
        return siteSettingService.getAboutContent();
    }

    @PutMapping
    public AboutContentResponse saveAboutContent(@Valid @RequestBody AboutContentRequest request) {
        return siteSettingService.saveAboutContent(request.content());
    }
}
