package pl.banalna.setting;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SiteSettingServiceTest {

    @Mock
    private SiteSettingRepository siteSettingRepository;

    @InjectMocks
    private SiteSettingService siteSettingService;

    @Test
    void returnsEmptyAboutContentUntilTheAuthorAddsIt() {
        when(siteSettingRepository.findById("about-content")).thenReturn(Optional.empty());

        assertEquals(new AboutContentResponse(""), siteSettingService.getAboutContent());
    }

    @Test
    void savesTrimmedAboutContent() {
        when(siteSettingRepository.save(any(SiteSetting.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        AboutContentResponse response = siteSettingService.saveAboutContent("  Moja historia.\nDrugi akapit.  ");

        assertEquals("Moja historia.\nDrugi akapit.", response.content());
        ArgumentCaptor<SiteSetting> savedSetting = ArgumentCaptor.forClass(SiteSetting.class);
        verify(siteSettingRepository).save(savedSetting.capture());
        assertEquals(response.content(), savedSetting.getValue().getValue());
    }
}
