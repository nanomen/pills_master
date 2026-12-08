import { distance } from './geometry'
import type { Point } from './geometry'

function snapshot(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  if (!width || !height) throw new Error('Изображение ещё не готово.')
  const scale = Math.min(1, 2048 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

async function decodePhoto(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return snapshot(image, image.naturalWidth, image.naturalHeight)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Keep the long rails horizontal in the analysis, including for portrait phone photos.
export function orientTable(photo: HTMLCanvasElement, corners: Point[]) {
  const [a, b, c, d] = corners.map(p => ({ x: p.x * photo.width, y: p.y * photo.height }))
  if (distance(a, b) + distance(c, d) >= distance(b, c) + distance(d, a)) {
    return { photo, corners }
  }
  const rotated = document.createElement('canvas')
  rotated.width = photo.height
  rotated.height = photo.width
  const ctx = rotated.getContext('2d')!
  ctx.translate(0, rotated.height)
  ctx.rotate(-Math.PI / 2)
  ctx.drawImage(photo, 0, 0)
  const ordered = [corners[1], corners[2], corners[3], corners[0]]
  return { photo: rotated, corners: ordered.map(p => ({ x: p.y, y: 1 - p.x })) }
}

export function bindPhotoInputs(usePhoto: (photo: HTMLCanvasElement) => void, notify: (message: string) => void) {
  const fileInput = document.querySelector<HTMLInputElement>('#photo-file')!
  const chooseButton = document.querySelector<HTMLButtonElement>('#choose-photo')!
  const cameraButton = document.querySelector<HTMLButtonElement>('#take-photo')!
  const dialog = document.querySelector<HTMLDialogElement>('#capture-dialog')!
  const video = dialog.querySelector('video')!
  const status = dialog.querySelector<HTMLElement>('[role="status"]')!
  const shutter = dialog.querySelector<HTMLButtonElement>('#shutter')!
  let stream: MediaStream | null = null
  let cameraRequest = 0
  let fileRequest = 0

  function releaseCamera() {
    cameraRequest++
    stream?.getTracks().forEach(track => {
      track.onended = null
      track.stop()
    })
    stream = null
    video.pause()
    video.srcObject = null
    video.hidden = true
    shutter.disabled = true
  }

  function closeCamera() {
    releaseCamera()
    if (dialog.open) dialog.close()
  }

  function chooseFile() {
    closeCamera()
    fileInput.click()
  }

  chooseButton.onclick = chooseFile
  dialog.querySelector<HTMLButtonElement>('#choose-instead')!.onclick = chooseFile
  dialog.querySelector<HTMLButtonElement>('#cancel-capture')!.onclick = closeCamera
  dialog.addEventListener('close', () => { if (!dialog.open) releaseCamera() })
  dialog.addEventListener('cancel', releaseCamera)

  fileInput.onchange = async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ''
    if (!file) return
    const request = ++fileRequest
    chooseButton.setAttribute('aria-busy', 'true')
    try {
      const photo = await decodePhoto(file)
      if (request === fileRequest) usePhoto(photo)
    } catch {
      if (request === fileRequest) notify('Не удалось открыть фото. Выберите изображение в формате JPEG, PNG или WebP.')
    } finally {
      if (request === fileRequest) chooseButton.removeAttribute('aria-busy')
    }
  }

  cameraButton.onclick = async () => {
    fileRequest++
    chooseButton.removeAttribute('aria-busy')
    releaseCamera()
    const request = cameraRequest
    status.textContent = 'Подключаем камеру…'
    dialog.showModal()
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable')
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false
      })
      if (request !== cameraRequest) {
        media.getTracks().forEach(track => track.stop())
        return
      }
      stream = media
      video.srcObject = media
      video.hidden = false
      await video.play()
      if (request !== cameraRequest) return
      shutter.disabled = false
      status.textContent = 'Включите в кадр все шесть луз и нажмите «Снять».'
      media.getVideoTracks()[0].onended = () => {
        releaseCamera()
        status.textContent = 'Камера отключена. Можно выбрать готовое фото.'
      }
    } catch (error) {
      if (request !== cameraRequest) return
      releaseCamera()
      status.textContent = error instanceof Error && error.name === 'NotAllowedError'
        ? 'Разрешите доступ к камере в браузере или выберите готовое фото.'
        : 'Камера недоступна. Выберите готовое фото или проверьте подключение камеры.'
    }
  }

  shutter.onclick = () => {
    if (!stream || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return
    try {
      const photo = snapshot(video, video.videoWidth, video.videoHeight)
      closeCamera()
      usePhoto(photo)
    } catch {
      status.textContent = 'Не удалось снять кадр. Повторите попытку или выберите фото.'
    }
  }

  return function cancelPhotoInput() {
    fileRequest++
    chooseButton.removeAttribute('aria-busy')
    closeCamera()
  }
}
