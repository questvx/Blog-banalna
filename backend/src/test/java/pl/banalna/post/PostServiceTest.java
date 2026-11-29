package pl.banalna.post;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import pl.banalna.media.ImageCardCropService;

@ExtendWith(MockitoExtension.class)
class PostServiceTest {

    @Mock
    private PostRepository postRepository;

    @Mock
    private ImageCardCropService imageCardCropService;

    @InjectMocks
    private PostService postService;

    @Test
    void onlyListsPublishedPostsWithDatesThatHaveArrived() {
        LocalDate today = LocalDate.now(ZoneId.of("Europe/Warsaw"));
        when(postRepository.findAllByStatusAndPublishedDateLessThanEqualOrderByPublishedDateDesc(
                PostStatus.PUBLISHED, today)).thenReturn(List.of());

        assertEquals(List.of(), postService.findPublished());

        verify(postRepository).findAllByStatusAndPublishedDateLessThanEqualOrderByPublishedDateDesc(
                PostStatus.PUBLISHED, today);
    }

    @Test
    void doesNotExposeFutureDatedPostsById() {
        LocalDate today = LocalDate.now(ZoneId.of("Europe/Warsaw"));
        when(postRepository.findByIdAndStatusAndPublishedDateLessThanEqual(42L, PostStatus.PUBLISHED, today))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> postService.findPublishedById(42L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(postRepository).findByIdAndStatusAndPublishedDateLessThanEqual(
                42L, PostStatus.PUBLISHED, today);
    }
}
