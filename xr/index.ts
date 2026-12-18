const xr = navigator.xr!

xr.addEventListener("sessiongranted", (ev) => {
    ev.session.mode === "immersive-ar"
})

start.onclick = async () => {
    const session = await xr.requestSession("immersive-ar", {})

    const space = await session.requestReferenceSpace("local")

    console.log(space)
}
