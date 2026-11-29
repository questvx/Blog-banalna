package pl.banalna.api;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import pl.banalna.hormone.HormoneContentRequest;
import pl.banalna.hormone.HormoneContentResponse;
import pl.banalna.hormone.HormoneContentService;

@RestController
@RequestMapping("/api/admin/hormones")
public class AdminHormoneContentController {

    private final HormoneContentService hormoneContentService;

    public AdminHormoneContentController(HormoneContentService hormoneContentService) {
        this.hormoneContentService = hormoneContentService;
    }

    @GetMapping
    public HormoneContentResponse getContent() {
        return hormoneContentService.getContent();
    }

    @PutMapping
    public HormoneContentResponse saveContent(@Valid @RequestBody HormoneContentRequest request) {
        return hormoneContentService.saveContent(request);
    }
}
