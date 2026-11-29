package pl.banalna.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.banalna.hormone.HormoneContentResponse;
import pl.banalna.hormone.HormoneContentService;

@RestController
@RequestMapping("/api/hormones")
public class HormoneContentController {

    private final HormoneContentService hormoneContentService;

    public HormoneContentController(HormoneContentService hormoneContentService) {
        this.hormoneContentService = hormoneContentService;
    }

    @GetMapping
    public HormoneContentResponse getContent() {
        return hormoneContentService.getContent();
    }
}
