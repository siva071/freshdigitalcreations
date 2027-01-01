// Shrinks a photo before saving. Pictures are stored in the database and sent with every
// product list, and Vercel refuses replies over 4.5 MB, so full-size photos would break the page.
export async function shrinkImage(file, { max = 700, logo = false } = {}) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('This image could not be read. Use a JPG, PNG or WebP file.')); i.src = url })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * k)); canvas.height = Math.max(1, Math.round(img.height * k))
    const ctx = canvas.getContext('2d')
    if (!logo) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height) } // logos keep a clear background
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return logo ? canvas.toDataURL('image/webp', 0.9) : canvas.toDataURL('image/jpeg', 0.75)
  } finally { URL.revokeObjectURL(url) }
}
