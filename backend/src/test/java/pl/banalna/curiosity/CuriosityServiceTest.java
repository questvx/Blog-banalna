package pl.banalna.curiosity;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import pl.banalna.post.PostStatus;

@ExtendWith(MockitoExtension.class)
class CuriosityServiceTest {

    @Mock
    private CuriosityRepository curiosityRepository;

    @InjectMocks
    private CuriosityService curiosityService;

    @Test
    void onlyListsPublishedCuriositiesWithPublicationTimesThatHaveArrived() {
        LocalDateTime beforeCall = LocalDateTime.now(ZoneId.of("Europe/Warsaw")).minusSeconds(1);
        when(curiosityRepository.findAllByStatusAndCreatedAtLessThanEqualOrderByCreatedAtDesc(
                eq(PostStatus.PUBLISHED), any(LocalDateTime.class))).thenReturn(List.of());

        assertEquals(List.of(), curiosityService.findPublished());

        ArgumentCaptor<LocalDateTime> publicationTime = ArgumentCaptor.forClass(LocalDateTime.class);
        verify(curiosityRepository).findAllByStatusAndCreatedAtLessThanEqualOrderByCreatedAtDesc(
                eq(PostStatus.PUBLISHED), publicationTime.capture());
        assertFalse(publicationTime.getValue().isBefore(beforeCall));
        assertFalse(publicationTime.getValue().isAfter(LocalDateTime.now(ZoneId.of("Europe/Warsaw"))));
    }
}
