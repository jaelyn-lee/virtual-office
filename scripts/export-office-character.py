"""Export an edited office-character.blend without studio objects or preview poses."""
import bpy
from pathlib import Path
root=bpy.data.objects.get('OfficeCharacter')
if root is None: raise RuntimeError('OfficeCharacter root is missing')
project=Path(__file__).resolve().parents[1]
bpy.ops.object.select_all(action='DESELECT')
root.select_set(True)
for obj in root.children_recursive: obj.select_set(True)
# Runtime controls these joints. Preview rotations must not become the rest pose.
for name in ['Body','ArmLeft','ArmRight','LegLeft','LegRight','KneeLeft','KneeRight']:
    bpy.data.objects[name].rotation_euler=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(project/'public/models/office-character.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
