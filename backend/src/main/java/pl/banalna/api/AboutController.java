package pl.banalna.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.banalna.setting.AboutContentResponse;
import pl.banalna.setting.SiteSettingService;

@RestController
@RequestMapping("/api/about")
public class AboutController {

    private final SiteSettingService siteSettingService;

    public AboutController(SiteSettingService siteSettingService) {
        this.siteSettingService = siteSettingService;
    }

    @GetMapping
    public AboutContentResponse getAboutContent() {
        return siteSettingService.getAboutContent();
    }
}
