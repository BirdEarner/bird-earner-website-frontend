"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

// The crop box is a square. The app shows service images in square tiles,
// so the admin picks the part of the image that stays visible.
const VIEWPORT = 320;
const OUTPUT_SIZE = 800;
const MIN_CROP = 48;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function ImageCropDialog({ open, onClose, imageSrc, onCropComplete }) {
  const [imageEl, setImageEl] = useState(null);
  const [box, setBox] = useState({ x: 0, y: 0, size: VIEWPORT });
  const [viewport, setViewport] = useState(VIEWPORT);
  const canvasRef = useRef(null);
  const frameRef = useRef(null);

  // The frame shrinks on small screens, so measure it instead of assuming 320 px.
  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const update = () => setViewport(node.clientWidth || VIEWPORT);
    update();
    const observer = new window.ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [imageSrc]);

  useEffect(() => {
    setImageEl(null);
    if (!imageSrc) return;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => setImageEl(img);
    img.src = imageSrc;
  }, [imageSrc]);

  // Show the whole image, letterboxed, inside the square viewport.
  const display = useMemo(() => {
    if (!imageEl) return { left: 0, top: 0, width: viewport, height: viewport };
    const scale = Math.min(viewport / imageEl.width, viewport / imageEl.height);
    const width = imageEl.width * scale;
    const height = imageEl.height * scale;
    return {
      left: (viewport - width) / 2,
      top: (viewport - height) / 2,
      width,
      height,
    };
  }, [imageEl, viewport]);

  // Start with the largest square in the middle of the image.
  const resetBox = useCallback(() => {
    const size = Math.min(display.width, display.height);
    setBox({
      x: display.left + (display.width - size) / 2,
      y: display.top + (display.height - size) / 2,
      size,
    });
  }, [display]);

  useEffect(() => {
    resetBox();
  }, [resetBox]);

  // Move the box, or resize it from one corner. It stays square and inside the image.
  const computeBox = (start, mode, pointerX, pointerY) => {
    const dx = pointerX - start.x;
    const dy = pointerY - start.y;
    const startBox = start.box;
    const minSize = Math.min(MIN_CROP, display.width, display.height);

    if (mode === "move") {
      return {
        ...startBox,
        x: clamp(
          startBox.x + dx,
          display.left,
          display.left + display.width - startBox.size
        ),
        y: clamp(
          startBox.y + dy,
          display.top,
          display.top + display.height - startBox.size
        ),
      };
    }

    const anchorX = mode.includes("w") ? startBox.x + startBox.size : startBox.x;
    const anchorY = mode.includes("n") ? startBox.y + startBox.size : startBox.y;
    const cornerX = mode.includes("w") ? startBox.x : startBox.x + startBox.size;
    const cornerY = mode.includes("n") ? startBox.y : startBox.y + startBox.size;

    const roomX = mode.includes("w")
      ? anchorX - display.left
      : display.left + display.width - anchorX;
    const roomY = mode.includes("n")
      ? anchorY - display.top
      : display.top + display.height - anchorY;

    const wanted = Math.max(
      Math.abs(cornerX + dx - anchorX),
      Math.abs(cornerY + dy - anchorY)
    );
    const size = clamp(wanted, minSize, Math.max(minSize, Math.min(roomX, roomY)));

    return {
      size,
      x: mode.includes("w") ? anchorX - size : anchorX,
      y: mode.includes("n") ? anchorY - size : anchorY,
    };
  };

  const startDrag = (event, mode) => {
    event.preventDefault();
    event.stopPropagation();
    const start = { x: event.clientX, y: event.clientY, box: { ...box } };

    const handleMove = (moveEvent) => {
      setBox(computeBox(start, mode, moveEvent.clientX, moveEvent.clientY));
    };
    const handleUp = () => {
      document.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerup", handleUp);
    };
    document.addEventListener("pointermove", handleMove);
    document.addEventListener("pointerup", handleUp);
  };

  const getCroppedImg = useCallback(() => {
    if (!imageEl || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    // Map the square back to pixels of the original image.
    const scale = imageEl.width / display.width;
    const sourceX = clamp((box.x - display.left) * scale, 0, imageEl.width);
    const sourceY = clamp((box.y - display.top) * scale, 0, imageEl.height);
    const sourceSize = Math.min(
      box.size * scale,
      imageEl.width - sourceX,
      imageEl.height - sourceY
    );

    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    ctx.drawImage(
      imageEl,
      sourceX,
      sourceY,
      sourceSize,
      sourceSize,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE
    );

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], "service-image.jpg", { type: "image/jpeg" });
          const url = URL.createObjectURL(blob);
          onCropComplete(file, url);
        }
      },
      "image/jpeg",
      0.9
    );
  }, [imageEl, box, display, onCropComplete]);

  if (!imageSrc) return null;

  const handles = [
    { mode: "nw", className: "-top-1.5 -left-1.5 cursor-nwse-resize" },
    { mode: "ne", className: "-top-1.5 -right-1.5 cursor-nesw-resize" },
    { mode: "sw", className: "-bottom-1.5 -left-1.5 cursor-nesw-resize" },
    { mode: "se", className: "-bottom-1.5 -right-1.5 cursor-nwse-resize" },
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg">
        <DialogHeader>
          <DialogTitle>Crop image to a square</DialogTitle>
        </DialogHeader>

        <p className="text-xs text-gray-500">
          Drag the square to choose the part of the image to keep. Drag a
          corner to make the square bigger or smaller. The square is exactly
          what users see on the home page and in the service list.
        </p>

        <div
          ref={frameRef}
          className="relative mx-auto aspect-square w-full max-w-80 overflow-hidden rounded-lg bg-gray-900 select-none touch-none"
          onPointerDown={(event) => startDrag(event, "move")}
        >
          {imageEl && (
            <img
              src={imageSrc}
              alt="Crop preview"
              className="absolute pointer-events-none"
              style={{
                left: display.left,
                top: display.top,
                width: display.width,
                height: display.height,
              }}
              draggable={false}
            />
          )}

          <div
            className="absolute border-2 border-white cursor-move"
            style={{
              left: box.x,
              top: box.y,
              width: box.size,
              height: box.size,
              boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
            }}
          >
            {/* Rule-of-thirds guides */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40" />
              <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40" />
              <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40" />
              <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40" />
            </div>

            {handles.map((handle) => (
              <div
                key={handle.mode}
                onPointerDown={(event) => startDrag(event, handle.mode)}
                className={`absolute h-3 w-3 rounded-sm border border-gray-900 bg-white ${handle.className}`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={resetBox}>
            Reset
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" onClick={getCroppedImg}>
              Apply crop
            </Button>
          </div>
        </div>

        <canvas ref={canvasRef} className="hidden" />
      </DialogContent>
    </Dialog>
  );
}
