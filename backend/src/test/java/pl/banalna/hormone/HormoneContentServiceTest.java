package pl.banalna.hormone;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import pl.banalna.setting.SiteSetting;
import pl.banalna.setting.SiteSettingRepository;

@ExtendWith(MockitoExtension.class)
class HormoneContentServiceTest {

    @Mock
    private SiteSettingRepository siteSettingRepository;

    private HormoneContentService hormoneContentService;

    @BeforeEach
    void setUp() {
        hormoneContentService = new HormoneContentService(siteSettingRepository, new ObjectMapper());
    }

    @Test
    void returnsEmptyContentWhenNoAuthorChangesHaveBeenSaved() {
        when(siteSettingRepository.findById("hormone-content")).thenReturn(Optional.empty());

        assertEquals(new HormoneContentResponse(List.of()), hormoneContentService.getContent());
    }

    @Test
    void savesAndReturnsContentForEveryMood() {
        List<HormoneMoodContent> moods = List.of(
                mood("zlosnica"),
                mood("lokietka"),
                mood("krolowa-swiata"),
                mood("placzka"),
                mood("kociak"));
        when(siteSettingRepository.save(any(SiteSetting.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        HormoneContentResponse response = hormoneContentService.saveContent(new HormoneContentRequest(moods));

        assertEquals(moods, response.moods());
        ArgumentCaptor<SiteSetting> savedSetting = ArgumentCaptor.forClass(SiteSetting.class);
        verify(siteSettingRepository).save(savedSetting.capture());
        when(siteSettingRepository.findById("hormone-content")).thenReturn(Optional.of(savedSetting.getValue()));
        assertEquals(response, hormoneContentService.getContent());
    }

    @Test
    void rejectsContentThatDoesNotContainEveryMoodExactlyOnce() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> hormoneContentService.saveContent(new HormoneContentRequest(List.of(mood("zlosnica")))));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    private HormoneMoodContent mood(String id) {
        return new HormoneMoodContent(
                id,
                "Nazwa",
                "Krótki opis.",
                List.of(new HormoneMoodSectionContent("Nagłówek", List.of("Opis."))));
    }
}
