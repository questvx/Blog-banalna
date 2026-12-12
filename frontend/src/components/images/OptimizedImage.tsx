import { useState, type ComponentPropsWithoutRef } from 'react'
import { getOptimizedImageUrl, type OptimizedImageVariant } from '../../data/optimizedImages'

type OptimizedImageProps = Omit<ComponentPropsWithoutRef<'img'>, 'src'> & {
  preferOriginal?: boolean
  src: string
  variant: OptimizedImageVariant
}

function OptimizedImage({ preferOriginal = false, src, variant, onError, ...props }: OptimizedImageProps) {
  const optimizedSrc = getOptimizedImageUrl(src, variant)
  const [failedOptimizedSrc, setFailedOptimizedSrc] = useState('')
  const useOriginal = preferOriginal || optimizedSrc === src || failedOptimizedSrc === optimizedSrc

  return (
    <img
      {...props}
      src={useOriginal ? src : optimizedSrc}
      onError={(event) => {
        if (!useOriginal) {
          setFailedOptimizedSrc(optimizedSrc)
          return
        }
        onError?.(event)
      }}
    />
  )
}

export default OptimizedImage
