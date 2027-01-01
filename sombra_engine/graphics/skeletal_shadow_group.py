from pyglet.graphics import ShaderProgram
from pyglet.graphics.shader import UniformBufferRegion
from pyglet.math import Mat4

from sombra_engine.graphics.shadow_group import ShadowGroup


class SkeletalShadowGroup(ShadowGroup):
    def __init__(
        self,
        light_transform: Mat4,
        program: ShaderProgram,
        bones_ubo_region: UniformBufferRegion,
        matrix: Mat4 = Mat4()
    ):
        self.bones_ubo_region = bones_ubo_region
        super().__init__(
            light_transform=light_transform,
            program=program,
            matrix=matrix
        )
        self.set_uniform_buffer(
            self.bones_ubo_region,
            binding_index=program.uniform_blocks['BonesBlock'].binding
        )

