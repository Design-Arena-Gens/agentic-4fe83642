'use client'

import { useRef, useState, useEffect, MouseEvent } from 'react'
import styles from './page.module.css'

type Tool = 'pencil' | 'brush' | 'eraser' | 'line' | 'rectangle' | 'circle' | 'fill'

export default function Paint() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [tool, setTool] = useState<Tool>('pencil')
  const [color, setColor] = useState('#000000')
  const [brushSize, setBrushSize] = useState(2)
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })
  const [snapshot, setSnapshot] = useState<ImageData | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }, [])

  const startDrawing = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    setIsDrawing(true)
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    setStartPos({ x, y })
    setSnapshot(ctx.getImageData(0, 0, canvas.width, canvas.height))

    if (tool === 'pencil' || tool === 'brush' || tool === 'eraser') {
      ctx.beginPath()
      ctx.moveTo(x, y)
    }
  }

  const draw = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    if (tool === 'line' || tool === 'rectangle' || tool === 'circle') {
      if (snapshot) {
        ctx.putImageData(snapshot, 0, 0)
      }
    }

    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color
    ctx.fillStyle = color
    ctx.lineWidth = tool === 'brush' ? brushSize * 2 : brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    switch (tool) {
      case 'pencil':
      case 'brush':
      case 'eraser':
        ctx.lineTo(x, y)
        ctx.stroke()
        break

      case 'line':
        ctx.beginPath()
        ctx.moveTo(startPos.x, startPos.y)
        ctx.lineTo(x, y)
        ctx.stroke()
        break

      case 'rectangle':
        ctx.beginPath()
        ctx.rect(startPos.x, startPos.y, x - startPos.x, y - startPos.y)
        ctx.stroke()
        break

      case 'circle':
        ctx.beginPath()
        const radius = Math.sqrt(Math.pow(x - startPos.x, 2) + Math.pow(y - startPos.y, 2))
        ctx.arc(startPos.x, startPos.y, radius, 0, 2 * Math.PI)
        ctx.stroke()
        break

      case 'fill':
        break
    }
  }

  const stopDrawing = (e: MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return

    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (tool === 'fill') {
      const rect = canvas.getBoundingClientRect()
      const x = Math.floor(e.clientX - rect.left)
      const y = Math.floor(e.clientY - rect.top)
      floodFill(ctx, x, y, color)
    }

    setIsDrawing(false)
    ctx.beginPath()
    setSnapshot(null)
  }

  const floodFill = (ctx: CanvasRenderingContext2D, startX: number, startY: number, fillColor: string) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const pixels = imageData.data
    const targetColor = getPixelColor(pixels, startX, startY, canvas.width)
    const fillRGB = hexToRgb(fillColor)

    if (!fillRGB || colorsMatch(targetColor, fillRGB)) return

    const stack = [[startX, startY]]

    while (stack.length > 0) {
      const [x, y] = stack.pop()!

      if (x < 0 || x >= canvas.width || y < 0 || y >= canvas.height) continue

      const currentColor = getPixelColor(pixels, x, y, canvas.width)

      if (!colorsMatch(currentColor, targetColor)) continue

      setPixelColor(pixels, x, y, canvas.width, fillRGB)

      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
    }

    ctx.putImageData(imageData, 0, 0)
  }

  const getPixelColor = (pixels: Uint8ClampedArray, x: number, y: number, width: number) => {
    const index = (y * width + x) * 4
    return {
      r: pixels[index],
      g: pixels[index + 1],
      b: pixels[index + 2],
      a: pixels[index + 3]
    }
  }

  const setPixelColor = (pixels: Uint8ClampedArray, x: number, y: number, width: number, color: {r: number, g: number, b: number}) => {
    const index = (y * width + x) * 4
    pixels[index] = color.r
    pixels[index + 1] = color.g
    pixels[index + 2] = color.b
    pixels[index + 3] = 255
  }

  const colorsMatch = (a: {r: number, g: number, b: number}, b: {r: number, g: number, b: number}) => {
    return a.r === b.r && a.g === b.g && a.b === b.b
  }

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }

  const downloadImage = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const link = document.createElement('a')
    link.download = 'painting.png'
    link.href = canvas.toDataURL()
    link.click()
  }

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.toolSection}>
          <h3>Tools</h3>
          <div className={styles.tools}>
            <button
              className={`${styles.toolBtn} ${tool === 'pencil' ? styles.active : ''}`}
              onClick={() => setTool('pencil')}
              title="Pencil"
            >
              ✏️
            </button>
            <button
              className={`${styles.toolBtn} ${tool === 'brush' ? styles.active : ''}`}
              onClick={() => setTool('brush')}
              title="Brush"
            >
              🖌️
            </button>
            <button
              className={`${styles.toolBtn} ${tool === 'eraser' ? styles.active : ''}`}
              onClick={() => setTool('eraser')}
              title="Eraser"
            >
              🧹
            </button>
            <button
              className={`${styles.toolBtn} ${tool === 'fill' ? styles.active : ''}`}
              onClick={() => setTool('fill')}
              title="Fill"
            >
              🪣
            </button>
            <button
              className={`${styles.toolBtn} ${tool === 'line' ? styles.active : ''}`}
              onClick={() => setTool('line')}
              title="Line"
            >
              📏
            </button>
            <button
              className={`${styles.toolBtn} ${tool === 'rectangle' ? styles.active : ''}`}
              onClick={() => setTool('rectangle')}
              title="Rectangle"
            >
              ▭
            </button>
            <button
              className={`${styles.toolBtn} ${tool === 'circle' ? styles.active : ''}`}
              onClick={() => setTool('circle')}
              title="Circle"
            >
              ⭕
            </button>
          </div>
        </div>

        <div className={styles.toolSection}>
          <h3>Color</h3>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className={styles.colorPicker}
          />
          <div className={styles.colorPresets}>
            {['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'].map(c => (
              <button
                key={c}
                className={styles.colorBtn}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
              />
            ))}
          </div>
        </div>

        <div className={styles.toolSection}>
          <h3>Brush Size</h3>
          <input
            type="range"
            min="1"
            max="50"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className={styles.slider}
          />
          <span>{brushSize}px</span>
        </div>

        <div className={styles.toolSection}>
          <h3>Actions</h3>
          <button className={styles.actionBtn} onClick={clearCanvas}>
            Clear
          </button>
          <button className={styles.actionBtn} onClick={downloadImage}>
            Download
          </button>
        </div>
      </div>

      <div className={styles.canvasContainer}>
        <canvas
          ref={canvasRef}
          width={1200}
          height={700}
          className={styles.canvas}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
        />
      </div>
    </div>
  )
}
