import { expect, it, vi } from "vitest";
import { PeelGL } from "./peel-gl";

it.each(["vertex", "fragment", "link", "upload", "destroy"] as const)(
  "cleans up WebGL resources on %s",
  (phase) => {
    const program = {};
    const vertex = {};
    const fragment = {};
    const buffers = [{}, {}];
    const texture = {};
    const loseContext = vi.fn();
    const uploadError = new DOMException(
      "Texture upload failed",
      "SecurityError",
    );
    const gl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      createProgram: () => program,
      createShader: (type: number) => (type === 1 ? vertex : fragment),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: (shader: object) =>
        phase !== (shader === vertex ? "vertex" : "fragment"),
      getShaderInfoLog: () => "compile failed",
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: () => phase !== "link",
      getProgramInfoLog: () => "link failed",
      detachShader: vi.fn(),
      deleteShader: vi.fn(),
      deleteProgram: vi.fn(),
      useProgram: vi.fn(),
      getUniformLocation: vi.fn(),
      createBuffer: vi
        .fn()
        .mockReturnValueOnce(buffers[0])
        .mockReturnValueOnce(buffers[1]),
      bindBuffer: vi.fn(),
      bufferData: vi.fn(),
      getAttribLocation: () => 0,
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      createTexture: () => texture,
      bindTexture: vi.fn(),
      pixelStorei: vi.fn(),
      texImage2D: () => {
        if (phase === "upload") throw uploadError;
      },
      texParameteri: vi.fn(),
      uniform1i: vi.fn(),
      uniform1f: vi.fn(),
      uniform2f: vi.fn(),
      uniform3f: vi.fn(),
      frontFace: vi.fn(),
      enable: vi.fn(),
      blendFunc: vi.fn(),
      deleteBuffer: vi.fn(),
      deleteTexture: vi.fn(),
      getExtension: () => ({ loseContext }),
    };
    const canvas = document.createElement("canvas");
    Object.defineProperty(canvas, "getContext", { value: () => gl });
    const create = () =>
      new PeelGL(canvas, canvas, 100, 100, 100, 100, 1, 4, 4, 0.16);
    if (phase === "destroy") {
      const renderer = create();
      expect(gl.deleteProgram).not.toHaveBeenCalled();
      renderer.destroy();
      renderer.destroy();
      gl.useProgram.mockClear();
      renderer.setPaper(1, 1, 1);
      renderer.render(new Float32Array(4 * 4 * 8), 1);
      expect(gl.useProgram).not.toHaveBeenCalled();
      expect(gl.uniform3f).not.toHaveBeenCalled();
    } else {
      expect(create).toThrow(
        phase === "upload"
          ? uploadError
          : phase === "link"
            ? "link failed"
            : "compile failed",
      );
    }
    expect(gl.deleteShader).toHaveBeenCalledWith(vertex);
    if (phase !== "vertex")
      expect(gl.deleteShader).toHaveBeenCalledWith(fragment);
    if (phase === "upload" || phase === "destroy") {
      expect(gl.detachShader).toHaveBeenCalledWith(program, vertex);
      expect(gl.detachShader).toHaveBeenCalledWith(program, fragment);
      expect(gl.deleteBuffer.mock.calls).toEqual(
        buffers.map((buffer) => [buffer]),
      );
      expect(gl.deleteTexture).toHaveBeenCalledWith(texture);
    }
    expect(gl.deleteProgram).toHaveBeenCalledExactlyOnceWith(program);
    expect(loseContext).toHaveBeenCalledOnce();
  },
);
