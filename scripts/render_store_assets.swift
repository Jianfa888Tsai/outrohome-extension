#!/usr/bin/env swift
/*
 * OutroHome for YouTube™ — Chrome Web Store Visual Asset Renderer
 * Maintainer: OutroHome Contributors
 * License: MIT
 *
 * Renders copyright-clean 24-bit RGB graphics (raw RGB bytes) for Chrome Web
 * Store screenshots (1280x800) and small promo tile (440x280).
 */

import AppKit
import CoreGraphics
import Foundation

// MARK: - Palette

func rgb(_ r: Int, _ g: Int, _ b: Int, _ a: CGFloat = 1.0) -> NSColor {
    NSColor(
        srgbRed: CGFloat(r) / 255.0,
        green: CGFloat(g) / 255.0,
        blue: CGFloat(b) / 255.0,
        alpha: a
    )
}

let cSlate900 = rgb(15, 23, 42)     // #0F172A
let cSlate800 = rgb(30, 41, 59)     // #1E293B
let cSlate600 = rgb(71, 85, 105)    // #475569
let cSlate500 = rgb(100, 116, 139)  // #64748B
let cSlate400 = rgb(148, 163, 184)  // #94A3B8
let cSlate300 = rgb(203, 213, 225)  // #CBD5E1
let cSlate200 = rgb(226, 232, 240)  // #E2E8F0
let cSlate100 = rgb(241, 245, 249)  // #F1F5F9
let cSlate50  = rgb(248, 250, 252)  // #F8FAFC
let cWhite    = rgb(255, 255, 255)

let cTeal800  = rgb(17, 94, 89)     // #115E59
let cTeal700  = rgb(15, 118, 110)   // #0F766E
let cTeal500  = rgb(20, 184, 166)   // #14B8A6
let cTeal200  = rgb(153, 246, 228)  // #99F6E4
let cTeal100  = rgb(204, 251, 241)  // #CCFBF1
let cMint50   = rgb(240, 253, 250)  // #F0FDFA

// MARK: - Canvas Helpers

func withCanvas(width: Int, height: Int, outURL: URL, draw: (CGContext) -> Void) throws {
    let bytesPerRow = width * 4
    var buffer = Data(count: bytesPerRow * height)
    guard let space = CGColorSpace(name: CGColorSpace.sRGB) else {
        fatalError("Could not create sRGB color space")
    }
    let bitmapInfo = CGImageAlphaInfo.noneSkipLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue

    buffer.withUnsafeMutableBytes { rawPtr in
        guard let base = rawPtr.baseAddress,
              let ctx = CGContext(
                data: base,
                width: width,
                height: height,
                bitsPerComponent: 8,
                bytesPerRow: bytesPerRow,
                space: space,
                bitmapInfo: bitmapInfo
              )
        else {
            fatalError("Failed to create CGContext")
        }

        ctx.setShouldAntialias(true)
        ctx.setAllowsAntialiasing(true)
        ctx.translateBy(x: 0, y: CGFloat(height))
        ctx.scaleBy(x: 1, y: -1)

        let nsCtx = NSGraphicsContext(cgContext: ctx, flipped: true)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = nsCtx
        draw(ctx)
        NSGraphicsContext.restoreGraphicsState()
    }

    // Strip the 4th padding byte from each RGBX pixel to produce 24-bit RGB
    let pixelCount = width * height
    var rgbOut = Data(count: pixelCount * 3)
    buffer.withUnsafeBytes { srcRaw in
        rgbOut.withUnsafeMutableBytes { dstRaw in
            let src = srcRaw.bindMemory(to: UInt8.self)
            let dst = dstRaw.bindMemory(to: UInt8.self)
            for i in 0..<pixelCount {
                let s = i * 4
                let d = i * 3
                dst[d] = src[s]
                dst[d + 1] = src[s + 1]
                dst[d + 2] = src[s + 2]
            }
        }
    }
    try rgbOut.write(to: outURL)
}

func fillLinearGradient(
    _ ctx: CGContext,
    rect: CGRect,
    startColor: NSColor,
    endColor: NSColor,
    startPoint: CGPoint,
    endPoint: CGPoint
) {
    guard let space = CGColorSpace(name: CGColorSpace.sRGB),
          let grad = CGGradient(
            colorsSpace: space,
            colors: [startColor.cgColor, endColor.cgColor] as CFArray,
            locations: [0.0, 1.0]
          )
    else { return }
    ctx.saveGState()
    ctx.clip(to: rect)
    ctx.drawLinearGradient(grad, start: startPoint, end: endPoint, options: [.drawsBeforeStartLocation, .drawsAfterEndLocation])
    ctx.restoreGState()
}

func fillRoundedRect(
    _ rect: CGRect,
    radius: CGFloat,
    fill: NSColor,
    stroke: NSColor? = nil,
    lineWidth: CGFloat = 1.0
) {
    let path = NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius)
    fill.setFill()
    path.fill()
    if let strokeColor = stroke {
        strokeColor.setStroke()
        path.lineWidth = lineWidth
        path.stroke()
    }
}

func fillRoundedRectShadowed(
    _ ctx: CGContext,
    _ rect: CGRect,
    radius: CGFloat,
    fill: NSColor,
    stroke: NSColor? = nil,
    lineWidth: CGFloat = 1.0,
    shadowBlur: CGFloat = 24,
    shadowOffsetY: CGFloat = 8,
    shadowAlpha: CGFloat = 0.12
) {
    ctx.saveGState()
    ctx.setShadow(
        offset: CGSize(width: 0, height: -shadowOffsetY),
        blur: shadowBlur,
        color: NSColor(white: 0.02, alpha: shadowAlpha).cgColor
    )
    fillRoundedRect(rect, radius: radius, fill: fill, stroke: nil)
    ctx.restoreGState()
    if let strokeColor = stroke {
        let path = NSBezierPath(roundedRect: rect, xRadius: radius, yRadius: radius)
        strokeColor.setStroke()
        path.lineWidth = lineWidth
        path.stroke()
    }
}

func drawText(
    _ text: String,
    in rect: CGRect,
    size: CGFloat,
    weight: NSFont.Weight = .regular,
    color: NSColor = cSlate900,
    alignment: NSTextAlignment = .left,
    lineSpacing: CGFloat = 3.0
) {
    let para = NSMutableParagraphStyle()
    para.alignment = alignment
    para.lineBreakMode = .byWordWrapping
    para.lineSpacing = lineSpacing
    let attrs: [NSAttributedString.Key: Any] = [
        .font: NSFont.systemFont(ofSize: size, weight: weight),
        .foregroundColor: color,
        .paragraphStyle: para
    ]
    NSAttributedString(string: text, attributes: attrs).draw(
        with: rect,
        options: [.usesLineFragmentOrigin, .usesFontLeading]
    )
}

func measureTextWidth(_ text: String, size: CGFloat, weight: NSFont.Weight) -> CGFloat {
    let attrs: [NSAttributedString.Key: Any] = [
        .font: NSFont.systemFont(ofSize: size, weight: weight)
    ]
    return ceil(NSAttributedString(string: text, attributes: attrs).size().width)
}

@discardableResult
func drawPill(
    _ text: String,
    x: CGFloat,
    y: CGFloat,
    height: CGFloat = 30,
    padX: CGFloat = 14,
    fontSize: CGFloat = 13,
    weight: NSFont.Weight = .semibold,
    fill: NSColor = cTeal100,
    stroke: NSColor? = cTeal200,
    textColor: NSColor = cTeal800
) -> CGFloat {
    let textW = measureTextWidth(text, size: fontSize, weight: weight)
    let pillW = textW + padX * 2
    let rect = CGRect(x: x, y: y, width: pillW, height: height)
    fillRoundedRect(rect, radius: height / 2, fill: fill, stroke: stroke, lineWidth: 1.0)
    let textRect = CGRect(x: x, y: y + (height - fontSize * 1.28) / 2.0, width: pillW, height: fontSize * 1.4)
    drawText(text, in: textRect, size: fontSize, weight: weight, color: textColor, alignment: .center, lineSpacing: 0)
    return pillW
}

func drawToggle(x: CGFloat, y: CGFloat, width: CGFloat, height: CGFloat, isOn: Bool) {
    let bg = isOn ? cTeal700 : cSlate400
    fillRoundedRect(CGRect(x: x, y: y, width: width, height: height), radius: height / 2, fill: bg)
    let pad: CGFloat = 3
    let knob = height - pad * 2
    let knobX = isOn ? (x + width - pad - knob) : (x + pad)
    fillRoundedRect(CGRect(x: knobX, y: y + pad, width: knob, height: knob), radius: knob / 2, fill: cWhite)
}

// MARK: - Brand Vector Icon (Matches icons/icon*.png)

func drawOutroHomeIcon(in rect: CGRect) {
    let s = min(rect.width, rect.height)
    let ox = rect.origin.x
    let oy = rect.origin.y
    func pt(_ nx: CGFloat, _ ny: CGFloat) -> CGPoint {
        CGPoint(x: ox + nx * s, y: oy + ny * s)
    }

    let boxRect = CGRect(x: ox + 0.04 * s, y: oy + 0.04 * s, width: 0.92 * s, height: 0.92 * s)
    fillRoundedRect(boxRect, radius: 0.21 * s, fill: cTeal700, stroke: cTeal800, lineWidth: max(1.0, 0.03 * s))

    let house = NSBezierPath()
    house.lineCapStyle = .round
    house.lineJoinStyle = .round
    house.lineWidth = max(1.5, 0.082 * s)
    cMint50.setStroke()

    // Roof
    house.move(to: pt(0.16, 0.47))
    house.line(to: pt(0.50, 0.19))
    house.line(to: pt(0.84, 0.47))
    house.stroke()

    // Walls + foundation
    let walls = NSBezierPath()
    walls.lineCapStyle = .round
    walls.lineJoinStyle = .round
    walls.lineWidth = max(1.5, 0.082 * s)
    walls.move(to: pt(0.24, 0.42))
    walls.line(to: pt(0.24, 0.80))
    walls.line(to: pt(0.76, 0.80))
    walls.line(to: pt(0.76, 0.42))
    walls.stroke()

    // Curved left-pointing return arrow inside house
    let arrow = NSBezierPath()
    arrow.lineCapStyle = .round
    arrow.lineJoinStyle = .round
    arrow.lineWidth = max(1.3, 0.066 * s)
    cTeal200.setStroke()
    arrow.move(to: pt(0.41, 0.675))
    arrow.line(to: pt(0.56, 0.675))
    arrow.appendArc(
        withCenter: pt(0.56, 0.59),
        radius: 0.085 * s,
        startAngle: 90,
        endAngle: -90,
        clockwise: true
    )
    arrow.line(to: pt(0.39, 0.505))
    arrow.stroke()

    let head = NSBezierPath()
    head.lineCapStyle = .round
    head.lineJoinStyle = .round
    head.lineWidth = max(1.3, 0.066 * s)
    head.move(to: pt(0.455, 0.435))
    head.line(to: pt(0.375, 0.505))
    head.line(to: pt(0.455, 0.575))
    head.stroke()
}

func drawCheckBadge(center: CGPoint, radius: CGFloat) {
    fillRoundedRect(
        CGRect(x: center.x - radius, y: center.y - radius, width: radius * 2, height: radius * 2),
        radius: radius,
        fill: cTeal100
    )
    let p = NSBezierPath()
    p.lineCapStyle = .round
    p.lineJoinStyle = .round
    p.lineWidth = 2.6
    cTeal700.setStroke()
    p.move(to: CGPoint(x: center.x - radius * 0.42, y: center.y + 0.5))
    p.line(to: CGPoint(x: center.x - radius * 0.1, y: center.y + radius * 0.36))
    p.line(to: CGPoint(x: center.x + radius * 0.46, y: center.y - radius * 0.34))
    p.stroke()
}

// MARK: - Screenshot 1: Cancellable Countdown Toast (1280x800)

func renderScreenshot1(to url: URL) throws {
    try withCanvas(width: 1280, height: 800, outURL: url) { ctx in
        fillLinearGradient(
            ctx,
            rect: CGRect(x: 0, y: 0, width: 1280, height: 800),
            startColor: cSlate50,
            endColor: cMint50,
            startPoint: CGPoint(x: 0, y: 0),
            endPoint: CGPoint(x: 1280, y: 800)
        )

        // Header
        drawOutroHomeIcon(in: CGRect(x: 72, y: 38, width: 68, height: 68))
        drawText(
            "Finished watching? Return straight to a fresh Home feed.",
            in: CGRect(x: 158, y: 36, width: 1050, height: 42),
            size: 29,
            weight: .bold,
            color: cSlate900
        )
        var px: CGFloat = 158
        px += drawPill("Cancellable 3s Countdown", x: px, y: 82) + 10
        px += drawPill("Preserves Back History", x: px, y: 82) + 10
        _ = drawPill("Zero Data Collected", x: px, y: 82)

        // Abstract Browser Window Mockup
        let winRect = CGRect(x: 72, y: 146, width: 1136, height: 614)
        fillRoundedRectShadowed(ctx, winRect, radius: 16, fill: cWhite, stroke: cSlate300, lineWidth: 1.5, shadowBlur: 28, shadowOffsetY: 10, shadowAlpha: 0.12)

        // Browser Top Chrome
        ctx.saveGState()
        NSBezierPath(roundedRect: winRect, xRadius: 16, yRadius: 16).addClip()
        fillRoundedRect(CGRect(x: 72, y: 146, width: 1136, height: 46), radius: 0, fill: cSlate100)
        ctx.restoreGState()
        // Divider line below chrome
        fillRoundedRect(CGRect(x: 72, y: 192, width: 1136, height: 1), radius: 0, fill: cSlate200)

        for i in 0..<3 {
            fillRoundedRect(CGRect(x: 96 + CGFloat(i) * 20, y: 163, width: 12, height: 12), radius: 6, fill: cSlate300)
        }
        fillRoundedRect(CGRect(x: 350, y: 155, width: 580, height: 28), radius: 14, fill: cWhite, stroke: cSlate200, lineWidth: 1)
        drawText(
            "https://www.youtube.com/watch?v=example",
            in: CGRect(x: 370, y: 160, width: 540, height: 20),
            size: 12.5,
            weight: .medium,
            color: cSlate500,
            alignment: .center
        )
        // Small extension toolbar badge in browser chrome
        drawOutroHomeIcon(in: CGRect(x: 1160, y: 157, width: 24, height: 24))

        // Main Player Canvas (Abstract geometric landscape — 100% original art)
        let playerRect = CGRect(x: 100, y: 214, width: 760, height: 432)
        fillRoundedRect(playerRect, radius: 12, fill: cSlate900)
        ctx.saveGState()
        NSBezierPath(roundedRect: playerRect, xRadius: 12, yRadius: 12).addClip()
        fillLinearGradient(
            ctx,
            rect: playerRect,
            startColor: cSlate900,
            endColor: cSlate800,
            startPoint: CGPoint(x: 100, y: 214),
            endPoint: CGPoint(x: 860, y: 646)
        )
        // Subtle decorative geometric glow shapes
        fillRoundedRect(CGRect(x: 180, y: 260, width: 280, height: 280), radius: 140, fill: rgb(15, 118, 110, 0.16))
        fillRoundedRect(CGRect(x: 540, y: 310, width: 240, height: 240), radius: 120, fill: rgb(20, 184, 166, 0.10))

        // Center "Playback Complete" badge
        fillRoundedRect(CGRect(x: 345, y: 376, width: 270, height: 80), radius: 14, fill: rgb(15, 23, 42, 0.72), stroke: rgb(20, 184, 166, 0.45), lineWidth: 1.5)
        drawText(
            "Video Playback Complete",
            in: CGRect(x: 360, y: 392, width: 240, height: 24),
            size: 16,
            weight: .semibold,
            color: cMint50,
            alignment: .center
        )
        drawText(
            "12:40 / 12:40 · Ended Naturally",
            in: CGRect(x: 360, y: 420, width: 240, height: 20),
            size: 13,
            weight: .regular,
            color: cTeal200,
            alignment: .center
        )

        // Player bottom control strip
        fillRoundedRect(CGRect(x: 100, y: 604, width: 760, height: 42), radius: 0, fill: rgb(2, 6, 23, 0.55))
        fillRoundedRect(CGRect(x: 116, y: 604, width: 728, height: 4), radius: 2, fill: cTeal500)
        fillRoundedRect(CGRect(x: 836, y: 600, width: 12, height: 12), radius: 6, fill: cMint50)
        drawText("12:40 / 12:40", in: CGRect(x: 124, y: 617, width: 140, height: 20), size: 12, weight: .medium, color: cSlate300)
        ctx.restoreGState()

        // Skeleton title & channel row below player
        fillRoundedRect(CGRect(x: 100, y: 666, width: 520, height: 18), radius: 6, fill: cSlate200)
        fillRoundedRect(CGRect(x: 100, y: 698, width: 40, height: 40), radius: 20, fill: cSlate200)
        fillRoundedRect(CGRect(x: 152, y: 702, width: 180, height: 14), radius: 5, fill: cSlate200)
        fillRoundedRect(CGRect(x: 152, y: 722, width: 110, height: 11), radius: 4, fill: cSlate100)

        // Right Sidebar Wireframe Cards
        for row in 0..<4 {
            let cy = CGFloat(214 + row * 102)
            fillRoundedRect(CGRect(x: 884, y: cy, width: 150, height: 84), radius: 8, fill: cSlate100, stroke: cSlate200, lineWidth: 1)
            fillRoundedRect(CGRect(x: 1046, y: cy + 8, width: 136, height: 14), radius: 4, fill: cSlate200)
            fillRoundedRect(CGRect(x: 1046, y: cy + 30, width: 108, height: 12), radius: 4, fill: cSlate100)
            fillRoundedRect(CGRect(x: 1046, y: cy + 50, width: 76, height: 10), radius: 4, fill: cSlate100)
        }

        // Hero Overlay: OutroHome Shadow-DOM Countdown Toast (bottom-right of viewport)
        let toastRect = CGRect(x: 806, y: 642, width: 374, height: 88)
        fillRoundedRectShadowed(ctx, toastRect, radius: 12, fill: cSlate900, stroke: cSlate800, lineWidth: 1.5, shadowBlur: 22, shadowOffsetY: 8, shadowAlpha: 0.35)
        drawText(
            "Returning to YouTube Home in 3s…",
            in: CGRect(x: 824, y: 656, width: 254, height: 22),
            size: 14.5,
            weight: .semibold,
            color: cMint50
        )
        drawText(
            "OutroHome · Press Esc to stay",
            in: CGRect(x: 824, y: 682, width: 240, height: 18),
            size: 12,
            weight: .regular,
            color: cSlate400
        )
        let cancelRect = CGRect(x: 1086, y: 658, width: 76, height: 34)
        fillRoundedRect(cancelRect, radius: 7, fill: cTeal700)
        drawText("Cancel", in: CGRect(x: 1086, y: 666, width: 76, height: 20), size: 13, weight: .semibold, color: cMint50, alignment: .center)

        // Toast progress bar
        ctx.saveGState()
        NSBezierPath(roundedRect: toastRect, xRadius: 12, yRadius: 12).addClip()
        fillRoundedRect(CGRect(x: 806, y: 725, width: 374, height: 5), radius: 0, fill: cSlate800)
        fillRoundedRect(CGRect(x: 806, y: 725, width: 252, height: 5), radius: 0, fill: cTeal500)
        ctx.restoreGState()
    }
}

// MARK: - Screenshot 2: Popup Controls & Safety Guards (1280x800)

func renderScreenshot2(to url: URL) throws {
    try withCanvas(width: 1280, height: 800, outURL: url) { ctx in
        fillLinearGradient(
            ctx,
            rect: CGRect(x: 0, y: 0, width: 1280, height: 800),
            startColor: cSlate50,
            endColor: cMint50,
            startPoint: CGPoint(x: 0, y: 0),
            endPoint: CGPoint(x: 1280, y: 800)
        )

        // Left Column
        drawOutroHomeIcon(in: CGRect(x: 72, y: 58, width: 54, height: 54))
        _ = drawPill("OutroHome for YouTube™", x: 140, y: 70, height: 30, fontSize: 13.5)

        drawText(
            "Smart safety guards ON by default",
            in: CGRect(x: 72, y: 128, width: 620, height: 46),
            size: 33,
            weight: .bold,
            color: cSlate900
        )
        drawText(
            "Automatic homepage return with built-in protection for ads, Back-button navigation, playlists, and active comment drafts.",
            in: CGRect(x: 72, y: 178, width: 600, height: 52),
            size: 16,
            weight: .regular,
            color: cSlate600,
            lineSpacing: 4
        )

        let guardCards: [(String, String)] = [
            ("Ad-Yield Protection (Always ON)", "Yields to pre-, mid-, and post-roll ads without blocking, muting, or skipping."),
            ("Back-Button Loop Guard (Always ON)", "Arms only after observing playback so pressing Back never loops you home."),
            ("Playlist & Autoplay Aware", "Pauses redirect automatically during playlists, queues, and native Autoplay."),
            ("Comment & Scroll Safe", "Never interrupts while typing comments or reading below the player.")
        ]

        for (idx, item) in guardCards.enumerated() {
            let cy = CGFloat(254 + idx * 124)
            let card = CGRect(x: 72, y: cy, width: 604, height: 106)
            fillRoundedRectShadowed(ctx, card, radius: 12, fill: cWhite, stroke: cSlate200, lineWidth: 1.2, shadowBlur: 14, shadowOffsetY: 4, shadowAlpha: 0.06)
            drawCheckBadge(center: CGPoint(x: 112, y: cy + 53), radius: 18)
            drawText(item.0, in: CGRect(x: 148, y: cy + 20, width: 506, height: 26), size: 17, weight: .bold, color: cSlate900)
            drawText(item.1, in: CGRect(x: 148, y: cy + 48, width: 506, height: 42), size: 14, weight: .regular, color: cSlate600, lineSpacing: 3)
        }

        // Right Column: Crisp Faithful Popup Mockup
        let popupRect = CGRect(x: 744, y: 66, width: 464, height: 668)
        fillRoundedRectShadowed(ctx, popupRect, radius: 18, fill: cSlate50, stroke: cSlate300, lineWidth: 1.5, shadowBlur: 30, shadowOffsetY: 12, shadowAlpha: 0.14)

        // Popup Header
        let hdr = CGRect(x: 766, y: 88, width: 420, height: 78)
        fillRoundedRect(hdr, radius: 12, fill: cSlate900)
        drawOutroHomeIcon(in: CGRect(x: 784, y: 106, width: 42, height: 42))
        drawText("OutroHome", in: CGRect(x: 840, y: 103, width: 240, height: 26), size: 20, weight: .bold, color: cMint50)
        drawText("Auto Home Redirect for YouTube™", in: CGRect(x: 840, y: 130, width: 260, height: 20), size: 13, weight: .regular, color: cSlate300)
        drawToggle(x: 1116, y: 113, width: 52, height: 28, isOn: true)

        // Popup Inner Controls Panel
        let panel = CGRect(x: 766, y: 182, width: 420, height: 470)
        fillRoundedRect(panel, radius: 12, fill: cWhite, stroke: cSlate200, lineWidth: 1.2)

        drawText("Countdown before redirect", in: CGRect(x: 788, y: 202, width: 376, height: 20), size: 14.5, weight: .semibold, color: cSlate900)
        let selectBox = CGRect(x: 788, y: 230, width: 376, height: 42)
        fillRoundedRect(selectBox, radius: 8, fill: cWhite, stroke: cSlate300, lineWidth: 1.2)
        drawText("3s (Default)", in: CGRect(x: 804, y: 241, width: 300, height: 22), size: 15, weight: .medium, color: cSlate900)
        drawText("▾", in: CGRect(x: 1128, y: 240, width: 24, height: 22), size: 16, weight: .semibold, color: cSlate600, alignment: .center)

        fillRoundedRect(CGRect(x: 788, y: 288, width: 376, height: 1), radius: 0, fill: cSlate200)
        drawText("SAFETY GUARDS", in: CGRect(x: 788, y: 304, width: 376, height: 18), size: 12.5, weight: .bold, color: cTeal800)

        let popupToggles = [
            "Pause in playlists & queues",
            "Pause when YouTube Autoplay is ON",
            "Pause while typing comments or search",
            "Pause when scrolled below player"
        ]
        for (idx, label) in popupToggles.enumerated() {
            let ty = CGFloat(336 + idx * 52)
            drawText(label, in: CGRect(x: 788, y: ty + 4, width: 320, height: 22), size: 14.5, weight: .regular, color: cSlate900)
            drawToggle(x: 1118, y: ty + 2, width: 46, height: 25, isOn: true)
        }

        let assurance = CGRect(x: 788, y: 556, width: 376, height: 74)
        fillRoundedRect(assurance, radius: 9, fill: cMint50, stroke: cTeal100, lineWidth: 1.2)
        drawText(
            "Ad protection and Back-button loop guard are always active. Zero browsing data is collected.",
            in: CGRect(x: 804, y: 571, width: 344, height: 48),
            size: 13.5,
            weight: .medium,
            color: cTeal800,
            lineSpacing: 3
        )

        // Popup Footer
        drawText(
            "Maintainer: OutroHome Contributors",
            in: CGRect(x: 766, y: 668, width: 420, height: 20),
            size: 13,
            weight: .medium,
            color: cSlate600,
            alignment: .center
        )
        drawText(
            "Independent utility · Not affiliated with Alphabet Inc., Google LLC, or YouTube™.",
            in: CGRect(x: 766, y: 692, width: 420, height: 18),
            size: 11,
            weight: .regular,
            color: cSlate500,
            alignment: .center
        )
    }
}

// MARK: - Screenshot 3: Workflow & Privacy by Design (1280x800)

func renderScreenshot3(to url: URL) throws {
    try withCanvas(width: 1280, height: 800, outURL: url) { ctx in
        fillLinearGradient(
            ctx,
            rect: CGRect(x: 0, y: 0, width: 1280, height: 800),
            startColor: cSlate50,
            endColor: cMint50,
            startPoint: CGPoint(x: 0, y: 0),
            endPoint: CGPoint(x: 1280, y: 800)
        )

        drawOutroHomeIcon(in: CGRect(x: 72, y: 50, width: 58, height: 58))
        drawText(
            "How OutroHome works — 100% local, zero tracking",
            in: CGRect(x: 148, y: 58, width: 1060, height: 44),
            size: 30,
            weight: .bold,
            color: cSlate900
        )

        let steps: [(String, String, String, String)] = [
            (
                "STEP 1",
                "Video Ends Naturally",
                "Listens to standard HTML5 video ended events on /watch pages while ignoring ads, live streams, and loops.",
                "Watch Page · VOD Only"
            ),
            (
                "STEP 2",
                "Brief Safety Countdown",
                "Displays a clean bottom-right toast (default 3s, configurable 0s–10s) with an instant Cancel button and Esc key.",
                "Returning in 3s…  [Cancel]"
            ),
            (
                "STEP 3",
                "Fresh Homepage Load",
                "Navigates cleanly to youtube.com for freshly generated recommendations while keeping browser Back history intact.",
                "Full Reload · Back Safe"
            )
        ]

        let cardXs: [CGFloat] = [72, 469, 866]
        let cardW: CGFloat = 342
        let cardH: CGFloat = 324

        for i in 0..<3 {
            let cx = cardXs[i]
            let cy: CGFloat = 152
            let rect = CGRect(x: cx, y: cy, width: cardW, height: cardH)
            fillRoundedRectShadowed(ctx, rect, radius: 16, fill: cWhite, stroke: cSlate200, lineWidth: 1.4, shadowBlur: 18, shadowOffsetY: 6, shadowAlpha: 0.08)

            _ = drawPill(steps[i].0, x: cx + 26, y: cy + 28, height: 28, padX: 12, fontSize: 12, weight: .bold)
            drawText(steps[i].1, in: CGRect(x: cx + 26, y: cy + 72, width: cardW - 52, height: 30), size: 21, weight: .bold, color: cSlate900)
            drawText(steps[i].2, in: CGRect(x: cx + 26, y: cy + 114, width: cardW - 52, height: 112), size: 15, weight: .regular, color: cSlate600, lineSpacing: 4)

            let footerFill = (i == 1) ? cSlate900 : cMint50
            let footerStroke = (i == 1) ? cSlate800 : cTeal200
            let footerTextColor = (i == 1) ? cMint50 : cTeal800
            fillRoundedRect(CGRect(x: cx + 26, y: cy + 252, width: cardW - 52, height: 42), radius: 9, fill: footerFill, stroke: footerStroke, lineWidth: 1.0)
            drawText(steps[i].3, in: CGRect(x: cx + 36, y: cy + 263, width: cardW - 72, height: 20), size: 13.5, weight: .semibold, color: footerTextColor, alignment: .center)

            if i < 2 {
                let arrowCenter = CGPoint(x: cx + cardW + 27.5, y: cy + cardH / 2)
                fillRoundedRect(CGRect(x: arrowCenter.x - 17, y: arrowCenter.y - 17, width: 34, height: 34), radius: 17, fill: cTeal700)
                let ap = NSBezierPath()
                ap.lineCapStyle = .round
                ap.lineJoinStyle = .round
                ap.lineWidth = 2.4
                cMint50.setStroke()
                ap.move(to: CGPoint(x: arrowCenter.x - 7, y: arrowCenter.y))
                ap.line(to: CGPoint(x: arrowCenter.x + 6, y: arrowCenter.y))
                ap.move(to: CGPoint(x: arrowCenter.x + 1, y: arrowCenter.y - 5))
                ap.line(to: CGPoint(x: arrowCenter.x + 7, y: arrowCenter.y))
                ap.line(to: CGPoint(x: arrowCenter.x + 1, y: arrowCenter.y + 5))
                ap.stroke()
            }
        }

        // Bottom Deep Slate Privacy Panel
        let botRect = CGRect(x: 72, y: 518, width: 1136, height: 222)
        fillRoundedRectShadowed(ctx, botRect, radius: 18, fill: cSlate900, stroke: cSlate800, lineWidth: 1.5, shadowBlur: 24, shadowOffsetY: 8, shadowAlpha: 0.18)

        drawText("Privacy & Security by Design", in: CGRect(x: 110, y: 548, width: 800, height: 34), size: 24, weight: .bold, color: cMint50)
        drawText(
            "Built strictly on Manifest V3 least-privilege standards. Your watch history, video IDs, and URLs never leave your device.",
            in: CGRect(x: 110, y: 588, width: 1040, height: 26),
            size: 15.5,
            weight: .regular,
            color: cSlate300
        )

        let badges = [
            "Manifest V3",
            "Storage Permission Only",
            "Zero Remote Code",
            "Split Incognito",
            "Zero Watch History Stored"
        ]
        var bx: CGFloat = 110
        for b in badges {
            bx += drawPill(
                b,
                x: bx,
                y: 632,
                height: 36,
                padX: 16,
                fontSize: 13.5,
                weight: .semibold,
                fill: cSlate800,
                stroke: cTeal700,
                textColor: cTeal200
            ) + 12
        }

        drawText(
            "Maintainer: OutroHome Contributors · Independent utility — Not affiliated with Alphabet Inc., Google LLC, or YouTube™.",
            in: CGRect(x: 110, y: 692, width: 1060, height: 22),
            size: 13.5,
            weight: .regular,
            color: cSlate400
        )
    }
}

// MARK: - Small Promotional Tile (440x280)

func renderPromoSmall(to url: URL) throws {
    try withCanvas(width: 440, height: 280, outURL: url) { ctx in
        let rect = CGRect(x: 0, y: 0, width: 440, height: 280)
        fillLinearGradient(
            ctx,
            rect: rect,
            startColor: cSlate900,
            endColor: cTeal800,
            startPoint: CGPoint(x: 0, y: 0),
            endPoint: CGPoint(x: 440, y: 280)
        )

        // Subtle geometric depth circles
        fillRoundedRect(CGRect(x: -70, y: -70, width: 220, height: 220), radius: 110, fill: rgb(20, 184, 166, 0.10))
        fillRoundedRect(CGRect(x: 310, y: 150, width: 210, height: 210), radius: 105, fill: rgb(153, 246, 228, 0.08))

        drawOutroHomeIcon(in: CGRect(x: 183, y: 34, width: 74, height: 74))

        drawText(
            "OutroHome",
            in: CGRect(x: 20, y: 122, width: 400, height: 38),
            size: 30,
            weight: .bold,
            color: cMint50,
            alignment: .center
        )
        drawText(
            "Auto Home Redirect for YouTube™",
            in: CGRect(x: 20, y: 164, width: 400, height: 24),
            size: 14.5,
            weight: .medium,
            color: cTeal200,
            alignment: .center
        )

        let pillText = "Free ($0.00) · Zero Tracking · Safe Guards"
        let pillW = measureTextWidth(pillText, size: 12.5, weight: .semibold) + 32
        let pillX = (440 - pillW) / 2.0
        fillRoundedRect(
            CGRect(x: pillX, y: 208, width: pillW, height: 32),
            radius: 16,
            fill: rgb(15, 23, 42, 0.58),
            stroke: cTeal500,
            lineWidth: 1.2
        )
        drawText(
            pillText,
            in: CGRect(x: pillX, y: 215, width: pillW, height: 20),
            size: 12.5,
            weight: .semibold,
            color: cMint50,
            alignment: .center
        )
    }
}

// MARK: - Main

let args = CommandLine.arguments
guard args.count >= 2 else {
    fputs("Usage: render_store_assets.swift <output-dir>\n", stderr)
    exit(1)
}

let outDir = URL(fileURLWithPath: args[1], isDirectory: true)
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

try renderScreenshot1(to: outDir.appendingPathComponent("screenshot-1-countdown-toast.rgb"))
try renderScreenshot2(to: outDir.appendingPathComponent("screenshot-2-popup-controls.rgb"))
try renderScreenshot3(to: outDir.appendingPathComponent("screenshot-3-how-it-works-privacy.rgb"))
try renderPromoSmall(to: outDir.appendingPathComponent("promo-small-440x280.rgb"))
