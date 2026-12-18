function wait(n: number) {
    return new Promise((r) => setTimeout(r, n))
}

enum Cell {
    Zero,
    One,
    Two,
    Three,
    Four,
    Five,
    Six,
    Seven,
    Eight,

    Safe, // unknown number, but safe
    Flag,
    Unknown,
    Unreadable, // google particles are blocking our vision
}

const difficultyRaw = document.querySelector("g-dropdown-menu span")!.textContent
const difficulty = difficultyRaw as "Easy" | "Medium" | "Hard"
const canvas = document.querySelector("body > div > div > canvas") as HTMLCanvasElement
const ctx = canvas.getContext("2d")!
const width = { Easy: 10, Medium: 18, Hard: 24 }[difficulty]
const height = { Easy: 8, Medium: 14, Hard: 20 }[difficulty]
const mines = { Easy: 10, Medium: 40, Hard: 99 }[difficulty]
const pw = canvas.width / width
const ph = canvas.height / height

const COLOR_MAP: Record<Cell, string> = {
    [Cell.Unknown]: "#a2d149",
    [Cell.Zero]: "#e5c29f",
    [Cell.Flag]: "black",
    [Cell.One]: "#1976d2",
    [Cell.Two]: "#388e3c",
    [Cell.Three]: "#d32f2f",
    [Cell.Four]: "#7b1fa2",
    [Cell.Five]: "#ff8f00",
    [Cell.Six]: "#0097a7",
}

function measure(data: ImageData, r: number, c: number, R: number, G: number, B: number): number {
    let count = 0

    for (let dr = 0; dr < ph; dr++) {
        for (let dc = 0; dc < pw; dc++) {
            const x = Math.floor(dc + pw * c)
            const y = Math.floor(dr + ph * r)
            const i = 4 * (y * data.width + x)

            if (
                Math.abs(data.data[i + 0]! - R) <= 0
                && Math.abs(data.data[i + 1]! - G) <= 0
                && Math.abs(data.data[i + 2]! - B) <= 0
            ) {
                count++
            }
        }
    }

    return count / (pw * ph)
}

function scanCell(data: ImageData, r: number, c: number): Cell {
    const p_green1 = measure(data, r, c, 170, 215, 81)
    const p_green2 = measure(data, r, c, 162, 209, 73)

    const p_brown1 = measure(data, r, c, 229, 194, 159)
    const p_brown2 = measure(data, r, c, 215, 184, 153)

    const p_flag1 = measure(data, r, c, 242, 54, 7)
    const p_flag2 = measure(data, r, c, 230, 51, 7)

    const p_1 = measure(data, r, c, 25, 118, 210)
    const p_2 = measure(data, r, c, 56, 142, 60)
    const p_3 = measure(data, r, c, 211, 47, 47)
    const p_4 = measure(data, r, c, 123, 31, 162)
    const p_5 = measure(data, r, c, 255, 143, 0)
    const p_6 = measure(data, r, c, 0, 151, 167)
    const p_7 = measure(data, r, c, 66, 66, 66)

    return (
        p_green1 >= 0.99 || p_green2 >= 0.99 ? Cell.Unknown
        : p_flag1 >= 0.05 && p_flag2 >= 0.05 ? Cell.Flag
        : p_1 ? Cell.One
        : p_2 ? Cell.Two
        : p_3 ? Cell.Three
        : p_4 ? Cell.Four
        : p_5 ? Cell.Five
        : p_6 ? Cell.Six
        : p_7 ? Cell.Seven
        : p_brown1 >= 0.99 || p_brown2 >= 0.99 ? Cell.Zero
        : Cell.Unreadable
    )
}

function show(): void {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height, {
        pixelFormat: "rgba-unorm8",
        colorSpace: "srgb",
    })

    const cv2 = document.createElement("canvas")
    cv2.width = width
    cv2.height = height
    cv2.style = `image-rendering: pixelated; position: fixed; width: ${8 * width}px; height: ${8 * height}px; outline: 1px solid black`
    cv2.onclick = () => cv2.remove()

    const ctx2 = cv2.getContext("2d")!
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            const value = scanCell(data, r, c)
            ctx2.fillStyle = COLOR_MAP[value]
            ctx2.fillRect(c, r, 1, 1)
        }
    }

    document.body.appendChild(cv2)
}

function click(r: number, c: number, kind: Exclude<Action, Action.None>): void {
    const rect = canvas.getBoundingClientRect()
    const clientX = rect.left + (c + 0.5) * pw * (rect.width / canvas.width)
    const clientY = rect.top + (r + 0.5) * ph * (rect.height / canvas.height)
    const button = kind === Action.Flag ? 2 : 0

    canvas.dispatchEvent(new PointerEvent("mousedown", { button, clientX, clientY }))
    canvas.dispatchEvent(new PointerEvent("mouseup", { button }))
}

function scan(): Board {
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height, {
        pixelFormat: "rgba-unorm8",
        colorSpace: "srgb",
    })

    const cells: Cell[] = []
    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            cells.push(scanCell(data, r, c))
        }
    }

    return new Board(cells)
}

const OFFSET: [number, number][] = [
    [-1, -1],
    [-1, +1],
    [+1, -1],
    [+1, +1],
    [0, -1],
    [0, +1],
    [-1, 0],
    [+1, 0],
]

/** Returns `true` when a move was made. */
function move(): void {
    const grid = scan()
    const actions = grid.propogate(1)

    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            const action = actions[r * width + c]!
            if (action === Action.None) continue
            click(r, c, action)
        }
    }
}

function frame(): Promise<void> {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

const enum Action {
    None,
    Reveal,
    Flag,
}

class Board {
    constructor(readonly data: Cell[]) {}

    clone(): Board {
        return new Board(this.data.slice())
    }

    get(r: number, c: number): Cell {
        if (r < 0 || c < 0 || r >= height || c >= width) {
            return Cell.Zero
        }

        return this.data[r * width + c]!
    }

    getNeighbors(r: number, c: number): Cell[] {
        const neighbors: Cell[] = []

        for (const [x, y] of OFFSET) {
            if (0 <= r + y && r + y < height && 0 <= c + x && c + x < width) {
                neighbors.push(this.get(r + y, c + x))
            }
        }

        return neighbors
    }

    set(r: number, c: number, value: Cell): void {
        // if a cell has a known number, marking it safe would remove information,
        // so discard that call
        if (value === Cell.Safe) {
            const current = this.get(r, c)
            if (current <= Cell.Eight) return
        }

        this.data[r * width + c] = value
    }

    invalid(): boolean {
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                const self = this.get(r, c)
                if (!(Cell.Zero <= self && self <= Cell.Eight)) continue

                const neighbors = this.getNeighbors(r, c)
                const adjFlag = neighbors.filter((x) => x === Cell.Flag).length
                const adjFlaggable = neighbors.filter((x) => x >= Cell.Flag).length

                // too many flags
                if (adjFlag > self) {
                    return true
                }

                // not enough room for flags
                if (adjFlaggable < self) {
                    return true
                }
            }
        }

        return false
    }

    propogateOnce(actions: Action[], depth: number): boolean {
        let moved = false

        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                const self = this.get(r, c)
                if (!(Cell.One <= self && self <= Cell.Eight)) continue

                const adj = this.getNeighbors(r, c)
                if (!adj.includes(Cell.Unknown)) continue

                const adjacentFlags = adj.filter((x) => x === Cell.Flag).length
                const adjacentUnknown = adj.filter((x) => x === Cell.Unknown).length
                const adjacentUnreadable = adj.filter((x) => x === Cell.Unreadable).length

                if (adjacentFlags === self) {
                    for (const [x, y] of OFFSET) {
                        if (this.get(r + x, c + y) === Cell.Unknown) {
                            actions[(r + x) * width + (c + y)] = Action.Reveal
                            this.set(r + x, c + y, Cell.Safe)
                            moved = true
                        }
                    }
                }

                if (adjacentFlags + adjacentUnknown === self && adjacentUnreadable === 0) {
                    for (const [x, y] of OFFSET) {
                        if (this.get(r + x, c + y) === Cell.Unknown) {
                            actions[(r + x) * width + (c + y)] = Action.Flag
                            this.set(r + x, c + y, Cell.Flag)
                            moved = true
                        }
                    }
                }
            }
        }

        if (depth > 0) {
            for (let r = 0; r < height; r++) {
                for (let c = 0; c < width; c++) {
                    if (
                        this.get(r, c) === Cell.Unknown
                        && this.getNeighbors(r, c).some((x) => x <= Cell.Eight)
                    ) {
                        // const trySafe = this.clone()
                        // trySafe.set(r, c, Cell.Safe)
                        // trySafe.propogate(depth - 1)
                        // if (trySafe.invalid()) {
                        //     actions[r * width + c] = Action.Flag
                        //     this.set(r, c, Cell.Flag)
                        //     moved = true
                        // }

                        const tryFlag = this.clone()
                        tryFlag.set(r, c, Cell.Flag)
                        tryFlag.propogate(depth - 1)
                        if (tryFlag.invalid()) {
                            actions[r * width + c] = Action.Reveal
                            this.set(r, c, Cell.Safe)
                            moved = true
                        }
                    }
                }
            }
        }

        const totalFlagged = this.data.filter((x) => x === Cell.Flag).length
        if (totalFlagged === mines && this.data.some((x) => x === Cell.Unknown)) {
            for (let r = 0; r < height; r++) {
                for (let c = 0; c < width; c++) {
                    if (this.get(r, c) === Cell.Unknown) {
                        actions[r * width + c] = Action.Reveal
                        this.set(r, c, Cell.Safe)
                        moved = true
                    }
                }
            }
        }

        return moved
    }

    propogate(depth: number): Action[] {
        const actions = createActionList()
        while (this.propogateOnce(actions, depth));
        return actions
    }
}

function createActionList(): Action[] {
    return Array.from({ length: width * height }, () => Action.None)
}

Object.assign(globalThis, {
    show,
    move,
    Board,
})

while (true) {
    move()
    await frame()
}
