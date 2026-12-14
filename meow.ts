let accesses = 0

Object.defineProperty(globalThis, "zero", {
    get: (
        (x) => () =>
            x()
    )(function h() {
        accesses++
        switch (accesses) {
            case 1:
            case 4:
                return 0

            default:
                return Math.random()
        }
    }),
})
