package pl.banalna.hormone;

import java.util.List;
import java.util.Set;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import pl.banalna.setting.SiteSetting;
import pl.banalna.setting.SiteSettingRepository;

@Service
public class HormoneContentService {

    private static final String HORMONE_CONTENT_KEY = "hormone-content";
    private static final Set<String> HORMONE_IDS = Set.of(
            "zlosnica", "lokietka", "krolowa-swiata", "placzka", "kociak");
    private static final TypeReference<List<HormoneMoodContent>> CONTENT_TYPE = new TypeReference<>() {
    };

    private final SiteSettingRepository siteSettingRepository;
    private final ObjectMapper objectMapper;

    public HormoneContentService(SiteSettingRepository siteSettingRepository, ObjectMapper objectMapper) {
        this.siteSettingRepository = siteSettingRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public HormoneContentResponse getContent() {
        List<HormoneMoodContent> moods = siteSettingRepository.findById(HORMONE_CONTENT_KEY)
                .map(setting -> deserialize(setting.getValue()))
                .orElseGet(List::of);
        return new HormoneContentResponse(moods);
    }

    @Transactional
    public HormoneContentResponse saveContent(HormoneContentRequest request) {
        List<HormoneMoodContent> moods = request.moods();
        Set<String> submittedIds = moods.stream()
                .map(HormoneMoodContent::id)
                .collect(java.util.stream.Collectors.toSet());
        if (moods.size() != HORMONE_IDS.size() || !submittedIds.equals(HORMONE_IDS)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Provide content for every hormone mood exactly once.");
        }

        try {
            siteSettingRepository.save(new SiteSetting(HORMONE_CONTENT_KEY, objectMapper.writeValueAsString(moods)));
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Could not serialize hormone content.", exception);
        }
        return new HormoneContentResponse(moods);
    }

    private List<HormoneMoodContent> deserialize(String value) {
        try {
            return objectMapper.readValue(value, CONTENT_TYPE);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Stored hormone content is invalid.", exception);
        }
    }
}
