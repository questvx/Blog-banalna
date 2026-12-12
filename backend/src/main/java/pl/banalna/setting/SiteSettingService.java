package pl.banalna.setting;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SiteSettingService {

    private static final String HERO_MESSAGE_KEY = "hero-message";
    private static final String ABOUT_CONTENT_KEY = "about-content";
    private static final String DEFAULT_HERO_MESSAGE =
            "„Dziś jestem zmotywowana tak samo jak moje kapcie;\ndo siedzenia i dumnego patrzenia na świat.”";

    private final SiteSettingRepository siteSettingRepository;

    public SiteSettingService(SiteSettingRepository siteSettingRepository) {
        this.siteSettingRepository = siteSettingRepository;
    }

    @Transactional(readOnly = true)
    public HeroMessageResponse getHeroMessage() {
        String message = siteSettingRepository.findById(HERO_MESSAGE_KEY)
                .map(SiteSetting::getValue)
                .orElse(DEFAULT_HERO_MESSAGE);
        return new HeroMessageResponse(message);
    }

    @Transactional
    public HeroMessageResponse saveHeroMessage(String message) {
        String normalizedMessage = message.trim();
        siteSettingRepository.save(new SiteSetting(HERO_MESSAGE_KEY, normalizedMessage));
        return new HeroMessageResponse(normalizedMessage);
    }

    @Transactional(readOnly = true)
    public AboutContentResponse getAboutContent() {
        String content = siteSettingRepository.findById(ABOUT_CONTENT_KEY)
                .map(SiteSetting::getValue)
                .orElse("");
        return new AboutContentResponse(content);
    }

    @Transactional
    public AboutContentResponse saveAboutContent(String content) {
        String normalizedContent = content.trim();
        siteSettingRepository.save(new SiteSetting(ABOUT_CONTENT_KEY, normalizedContent));
        return new AboutContentResponse(normalizedContent);
    }
}
