import { useState } from 'react'


// Shows an image from the public folder if it exists. If it is missing, it renders
// nothing, so whatever color sits behind it stays visible.
function OptionalImage({ src, alt = '', className = '' }) {
  const [failed, setFailed] = useState(false)

  if (failed) return null

  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />
}

export default OptionalImage