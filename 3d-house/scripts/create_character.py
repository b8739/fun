import bpy
import math
import os

# ─── Clean scene ───
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()

# ─── Materials ───
def make_mat(name, color, roughness=0.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*[c/255 for c in color], 1)
    bsdf.inputs['Roughness'].default_value = roughness
    return mat

mat_white = make_mat('White', (255, 255, 255), 0.6)
mat_black = make_mat('Black', (30, 30, 30), 0.8)
mat_pink = make_mat('Pink', (255, 170, 170), 0.5)
mat_dark_pink = make_mat('DarkPink', (255, 130, 150), 0.5)
mat_outline = make_mat('Outline', (50, 50, 50), 0.7)
mat_staff = make_mat('Staff', (200, 160, 110), 0.6)
mat_gem = make_mat('Gem', (255, 100, 180), 0.2)

def assign_mat(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)

# ─── Helper ───
def add_sphere(name, radius, location, scale=(1,1,1), mat=mat_white, segments=24):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=segments//2,
        radius=radius, location=location
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    assign_mat(obj, mat)
    bpy.ops.object.shade_smooth()
    return obj

def add_cylinder(name, radius, depth, location, rotation=(0,0,0), mat=mat_outline):
    bpy.ops.mesh.primitive_cylinder_add(
        radius=radius, depth=depth, location=location, rotation=rotation
    )
    obj = bpy.context.active_object
    obj.name = name
    assign_mat(obj, mat)
    bpy.ops.object.shade_smooth()
    return obj

# ─── Body (둥근 몸통 — 약간 사각 느낌의 구) ───
body = add_sphere('Body', 0.55, (0, 0, 0.95), scale=(1.0, 0.85, 1.1))

# Subdivide & round to make it slightly boxy
bpy.ops.object.modifier_add(type='SUBSURF')
body.modifiers['Subdivision'].levels = 1

# ─── Ears ───
ear_l = add_sphere('EarL', 0.14, (-0.28, 0, 1.55), scale=(1, 0.7, 1))
ear_r = add_sphere('EarR', 0.14, (0.28, 0, 1.55), scale=(1, 0.7, 1))

# Ear insides (pink)
ear_l_in = add_sphere('EarLIn', 0.08, (-0.28, -0.06, 1.55), scale=(1, 0.5, 0.8), mat=mat_pink)
ear_r_in = add_sphere('EarRIn', 0.08, (0.28, -0.06, 1.55), scale=(1, 0.5, 0.8), mat=mat_pink)

# ─── Eyes (큰 동그란 눈) ───
eye_l = add_sphere('EyeL', 0.09, (-0.16, -0.42, 1.05), mat=mat_black, segments=16)
eye_r = add_sphere('EyeR', 0.09, (0.16, -0.42, 1.05), mat=mat_black, segments=16)

# Eye highlights
eye_hl_l = add_sphere('EyeHLL', 0.035, (-0.13, -0.48, 1.09), mat=make_mat('Highlight', (255,255,255), 0.1), segments=12)
eye_hl_r = add_sphere('EyeHLR', 0.035, (0.19, -0.48, 1.09), mat=make_mat('Highlight2', (255,255,255), 0.1), segments=12)

# ─── Cheeks (핑크 볼터치) ───
cheek_l = add_sphere('CheekL', 0.09, (-0.32, -0.35, 0.92), scale=(1.3, 0.6, 0.8), mat=mat_pink)
cheek_r = add_sphere('CheekR', 0.09, (0.32, -0.35, 0.92), scale=(1.3, 0.6, 0.8), mat=mat_pink)

# ─── Mouth (작은 미소) ───
mouth = add_sphere('Mouth', 0.03, (0, -0.44, 0.88), scale=(1.8, 0.5, 0.8), mat=mat_black, segments=12)

# ─── Arms (짧고 둥근 팔) ───
arm_l = add_cylinder('ArmL', 0.07, 0.3, (-0.5, 0, 0.85), rotation=(0, 0, 0.6), mat=mat_outline)
arm_r = add_cylinder('ArmR', 0.07, 0.3, (0.5, 0, 0.85), rotation=(0, 0, -0.6), mat=mat_outline)

# ─── Legs (짧고 뭉툭한 다리) ───
leg_l = add_cylinder('LegL', 0.08, 0.25, (-0.18, 0, 0.25), mat=mat_outline)
leg_r = add_cylinder('LegR', 0.08, 0.25, (0.18, 0, 0.25), mat=mat_outline)

# ─── Feet (발) ───
foot_l = add_sphere('FootL', 0.09, (-0.18, -0.02, 0.1), scale=(1, 1.2, 0.7), mat=mat_outline, segments=12)
foot_r = add_sphere('FootR', 0.09, (0.18, -0.02, 0.1), scale=(1, 1.2, 0.7), mat=mat_outline, segments=12)

# ─── Staff (지팡이) ───
staff = add_cylinder('Staff', 0.025, 1.2, (0.6, -0.1, 0.85), rotation=(0.2, 0, -0.3), mat=mat_staff)

# Staff gem (끝부분 보석)
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.08, location=(0.72, -0.15, 1.38))
gem = bpy.context.active_object
gem.name = 'Gem'
assign_mat(gem, mat_gem)
bpy.ops.object.shade_smooth()

# Gem glow ring
bpy.ops.mesh.primitive_torus_add(
    major_radius=0.12, minor_radius=0.015,
    location=(0.72, -0.15, 1.38),
    rotation=(math.pi/2, 0, 0)
)
ring = bpy.context.active_object
ring.name = 'GemRing'
assign_mat(ring, mat_dark_pink)
bpy.ops.object.shade_smooth()

# ─── Armature (리깅) ───
bpy.ops.object.armature_add(location=(0, 0, 0))
armature = bpy.context.active_object
armature.name = 'CharacterRig'

bpy.ops.object.mode_set(mode='EDIT')

# Root bone
root = armature.data.edit_bones['Bone']
root.name = 'Root'
root.head = (0, 0, 0)
root.tail = (0, 0, 0.5)

# Body bone
body_bone = armature.data.edit_bones.new('Body')
body_bone.parent = root
body_bone.head = (0, 0, 0.5)
body_bone.tail = (0, 0, 1.2)

# Head bone
head_bone = armature.data.edit_bones.new('Head')
head_bone.parent = body_bone
head_bone.head = (0, 0, 1.2)
head_bone.tail = (0, 0, 1.6)

# Leg bones
leg_l_bone = armature.data.edit_bones.new('LegL')
leg_l_bone.parent = root
leg_l_bone.head = (-0.18, 0, 0.4)
leg_l_bone.tail = (-0.18, 0, 0.1)

leg_r_bone = armature.data.edit_bones.new('LegR')
leg_r_bone.parent = root
leg_r_bone.head = (0.18, 0, 0.4)
leg_r_bone.tail = (0.18, 0, 0.1)

# Arm bones
arm_l_bone = armature.data.edit_bones.new('ArmL')
arm_l_bone.parent = body_bone
arm_l_bone.head = (-0.45, 0, 0.9)
arm_l_bone.tail = (-0.65, 0, 0.75)

arm_r_bone = armature.data.edit_bones.new('ArmR')
arm_r_bone.parent = body_bone
arm_r_bone.head = (0.45, 0, 0.9)
arm_r_bone.tail = (0.65, 0, 0.75)

bpy.ops.object.mode_set(mode='OBJECT')

# ─── Parent all meshes to armature ───
all_meshes = [o for o in bpy.data.objects if o.type == 'MESH']
for obj in all_meshes:
    obj.select_set(True)
armature.select_set(True)
bpy.context.view_layer.objects.active = armature
bpy.ops.object.parent_set(type='ARMATURE_AUTO')

# ─── Walk animation ───
armature.select_set(True)
bpy.context.view_layer.objects.active = armature
bpy.ops.object.mode_set(mode='POSE')

scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 30

def keyframe_bone(bone_name, frame, rotation):
    bone = armature.pose.bones[bone_name]
    bone.rotation_mode = 'XYZ'
    bone.rotation_euler = rotation
    bone.keyframe_insert(data_path='rotation_euler', frame=frame)

# Walk cycle
# Frame 1: neutral
keyframe_bone('LegL', 1, (0, 0, 0))
keyframe_bone('LegR', 1, (0, 0, 0))
keyframe_bone('ArmL', 1, (0, 0, 0))
keyframe_bone('ArmR', 1, (0, 0, 0))
keyframe_bone('Body', 1, (0, 0, 0))

# Frame 8: left forward
keyframe_bone('LegL', 8, (0.4, 0, 0))
keyframe_bone('LegR', 8, (-0.4, 0, 0))
keyframe_bone('ArmL', 8, (-0.3, 0, 0))
keyframe_bone('ArmR', 8, (0.3, 0, 0))
keyframe_bone('Body', 8, (0, 0, 0.03))

# Frame 15: neutral (up position — bounce)
keyframe_bone('LegL', 15, (0, 0, 0))
keyframe_bone('LegR', 15, (0, 0, 0))
keyframe_bone('ArmL', 15, (0, 0, 0))
keyframe_bone('ArmR', 15, (0, 0, 0))
keyframe_bone('Body', 15, (0, 0, 0))

# Frame 22: right forward
keyframe_bone('LegL', 22, (-0.4, 0, 0))
keyframe_bone('LegR', 22, (0.4, 0, 0))
keyframe_bone('ArmL', 22, (0.3, 0, 0))
keyframe_bone('ArmR', 22, (-0.3, 0, 0))
keyframe_bone('Body', 22, (0, 0, -0.03))

# Frame 30: back to neutral (loop)
keyframe_bone('LegL', 30, (0, 0, 0))
keyframe_bone('LegR', 30, (0, 0, 0))
keyframe_bone('ArmL', 30, (0, 0, 0))
keyframe_bone('ArmR', 30, (0, 0, 0))
keyframe_bone('Body', 30, (0, 0, 0))

bpy.ops.object.mode_set(mode='OBJECT')

# ─── Export GLB ───
output_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'character.glb')
os.makedirs(os.path.dirname(output_path), exist_ok=True)

bpy.ops.export_scene.gltf(
    filepath=output_path,
    export_format='GLB',
    export_animations=True,
    export_skins=True,
)

print(f"Exported to: {output_path}")
