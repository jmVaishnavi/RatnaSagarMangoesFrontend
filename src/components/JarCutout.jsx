/**
 * Clean transparent spice jar cutout matching the tall slender Yaji jar silhouette.
 */
export default function JarCutout({
  src,
  alt = 'Yaji spice jar',
  className = '',
  imgClassName = '',
  shadow = true,
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        shadow ? 'drop-shadow-[0_22px_36px_rgba(31,26,22,0.22)]' : ''
      } ${className}`}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`h-full w-full object-contain ${imgClassName}`}
      />
    </div>
  )
}
