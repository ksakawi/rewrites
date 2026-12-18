import { assert } from "../../nyalang/15/assert"

export class Scene {
    readonly cv = document.createElement("canvas")
    readonly gl = this.cv.getContext("webgl2")!

    createShader(type: "vert" | "frag", source: string) {
        const { gl } = this

        const type_gl = type === "vert" ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER
        const shader = gl.createShader(type_gl)
        assert(shader !== null)

        gl.shaderSource(shader, source)
        gl.compileShader(shader)

        const success = gl.getShaderParameter(shader, gl.COMPILE_STATUS)
        assert(success)

        return shader
    }

    createProgram(vert: WebGLShader, frag: WebGLShader) {
        const { gl } = this

        const program = gl.createProgram()
        gl.attachShader(program, vert)
        gl.attachShader(program, frag)
        gl.linkProgram(program)

        const success = gl.getProgramParameter(program, gl.LINK_STATUS)
        assert(success)
        return program
    }
}

const scene = new Scene()

const program = scene.createProgram(
    scene.createShader(
        "vert",
        `#version 300 es
            world
        `,
    ),
    scene.createShader(
        "frag",
        `#version 300 es
            world
        `,
    ),
)
