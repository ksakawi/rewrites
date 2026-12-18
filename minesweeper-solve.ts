const difficultyRaw = document.querySelector("g-dropdown-menu span")!.textContent
const difficulty = difficultyRaw as "Easy" | "Medium" | "Hard"
const canvas = document.querySelector("body > div > div > canvas") as HTMLCanvasElement
const ctx = canvas.getContext("2d")!
const width = { Easy: 10, Medium: 18, Hard: 24 }[difficulty]
const height = { Easy: 8, Medium: 14, Hard: 20 }[difficulty]
const mines = { Easy: 10, Medium: 40, Hard: 99 }[difficulty]
const pw = canvas.width / width
const ph = canvas.height / height
console.log({ pw, ph })

const data = ctx.getImageData(0, 0, canvas.width, canvas.height, {
    pixelFormat: "rgba-unorm8",
    colorSpace: "srgb",
})
for (let r = 0; r < height; r++) {
    const rowEl = document.createElement("div")
    rowEl.style = "display: flex; gap: 2px; margin-bottom: 2px"
    document.body.appendChild(rowEl)

    for (let c = 0; c < width; c++) {
        const el = document.createElement("div")
        el.style = "width: 60px; height: 60px; overflow: hidden; background: #eee"
        rowEl.appendChild(el)

        const p_green1 = measure(data, r, c, 170, 215, 81)
        const p_green2 = measure(data, r, c, 162, 209, 73)
        el.textContent = Math.max(p_green1, p_green2).toFixed(3)
    }
}

function measure(data: ImageData, r: number, c: number, R: number, G: number, B: number): number {
    let count = 0

    for (let dr = 0; dr < ph; dr++) {
        for (let dc = 0; dc < pw; dc++) {
            const x = Math.floor(dc + pw * c)
            const y = Math.floor(dr + ph * r)
            const i = 4 * (y * data.width + x)

            if (
                Math.abs(data.data[i + 0]! - R) <= 2
                && Math.abs(data.data[i + 1]! - G) <= 2
                && Math.abs(data.data[i + 2]! - B) <= 2
            ) {
                count++
            }
        }
    }

    return count / (pw * ph)
}
