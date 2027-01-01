from pyglet.graphics import Group, ShaderProgram
from pyglet.graphics.shader import UniformBufferRegion
from pyglet.math import Mat4

from sombra_engine.graphics import MaterialGroup
from sombra_engine.primitives import Material


class SkeletalMaterialGroup(MaterialGroup):
    def __init__(
        self,
        material: Material,
        program: ShaderProgram,
        bones_ubo_region: UniformBufferRegion,
        matrix: Mat4 = Mat4(),
        order: int = 0,
        parent: Group | None = None
    ):
        self.bones_ubo_region = bones_ubo_region
        super().__init__(
            material=material,
            program=program,
            matrix=matrix,
            order=order,
            parent=parent
        )
        self.set_uniform_buffer(
            self.bones_ubo_region,
            binding_index=program.uniform_blocks['BonesBlock'].binding
        )
