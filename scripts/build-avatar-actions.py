"""Run with Blender --background --python scripts/build-avatar-actions.py."""
import bpy, math, os
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.fps=30
root=bpy.data.objects.new('Preview_Y_up',None);scene.collection.objects.link(root);root.rotation_euler.x=math.pi/2

def pivot(name,parent,location):
 o=bpy.data.objects.new(name,None);scene.collection.objects.link(o);o.parent=parent;o.location=location;o.rotation_mode='XYZ';return o
body=pivot('Body',root,(0,0,0));left=pivot('ArmLeft',body,(-.25,.76,0));right=pivot('ArmRight',body,(.25,.76,0))
def mesh(name,parent,location,scale,color,sphere=False):
 if sphere:bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8)
 else:bpy.ops.mesh.primitive_cube_add()
 o=bpy.context.object;o.name=name;o.parent=parent;o.location=location;o.scale=scale
 mat=bpy.data.materials.new(name);mat.diffuse_color=(*color,1);o.data.materials.append(mat)
 return o
mesh('Torso',body,(0,.56,0),(.22,.26,.18),(.32,.55,.4))
mesh('Head',body,(0,1.08,0),(.29,.29,.29),(.85,.6,.4),True)
for arm in [left,right]:
 mesh('Sleeve',arm,(0,-.17,0),(.075,.18,.075),(.32,.55,.4))
 mesh('Hand',arm,(0,-.36,0),(.065,.065,.065),(.85,.6,.4),True)
for x in [-.1,.1]:mesh('Leg',root,(x,.16,0),(.07,.16,.07),(.2,.3,.25))
# Each row is (seconds, left X/Z, right X/Z, body X, right arm lift).
rest=(0,-.1,-.12,-.1,.12,0,0)
clips={
'wave':[rest,(.25,-.1,-.12,0,2.6,0,0),(.45,-.1,-.12,0,2.1,0,0),(.65,-.1,-.12,0,2.8,0,0),(.85,-.1,-.12,0,2.1,0,0),(1.05,-.1,-.12,0,2.8,0,0),(1.4,*rest[1:])],
'coffee':[rest,(.35,-.1,-.12,-1.8,-.25,0,0),(.75,-.1,-.12,-2.25,-.15,-.05,0),(1.15,-.1,-.12,-1.8,-.25,0,0),(1.6,*rest[1:])],
'highfive':[rest,(.25,-.1,-.12,-2.9,-.25,0,0),(.55,-.1,-.12,-2.5,-.15,-.12,0),(.85,-.1,-.12,-2.9,-.25,0,0),(1.2,*rest[1:])],
'clap':[rest,(.2,-1.3,-.75,-1.3,.75,0,0),(.35,-1.3,.65,-1.3,-.65,0,0),(.5,-1.3,-.75,-1.3,.75,0,0),(.65,-1.3,.65,-1.3,-.65,0,0),(.8,-1.3,-.75,-1.3,.75,0,0),(.95,-1.3,.65,-1.3,-.65,0,0),(1.25,*rest[1:])],
'hit':[rest,(.25,-.1,-.12,-3,-.1,0,.28),(.45,-.1,-.12,-1.8,-.05,.18,.55),(.65,-.1,-.12,-2.7,-.1,0,.25),(1.05,*rest[1:])],
}
start=1
for name,keys in clips.items():
 end=start+round(keys[-1][0]*30)
 scene.timeline_markers.new(name+'_start',frame=start);scene.timeline_markers.new(name+'_end',frame=end)
 for sec,lx,lz,rx,rz,bx,lift in keys:
  frame=start+round(sec*30)
  left.rotation_euler=(lx,0,lz);right.rotation_euler=(rx,0,rz);body.rotation_euler=(bx,0,0)
  right.location=(.25,.76+lift,.3 if name=='hit' and lift>.5 else 0)
  for o in [left,right,body]:o.keyframe_insert('rotation_euler',frame=frame)
  right.keyframe_insert('location',frame=frame)
 start=end+15
scene.frame_end=start;scene.frame_set(1)
# A ready-to-render preview camera and studio lights for editing in Blender.
bpy.ops.object.camera_add(location=(3,-5,2.6))
camera=bpy.context.object;camera.name='PreviewCamera';camera.rotation_euler=(Vector((0,0,.75))-camera.location).to_track_quat('-Z','Y').to_euler();camera.data.type='ORTHO';camera.data.ortho_scale=2.6;scene.camera=camera
for position,power,size in [((2,-3,4),500,4),((-3,-1,2),250,3)]:
 bpy.ops.object.light_add(type='AREA',location=position);light=bpy.context.object;light.data.energy=power;light.data.shape='DISK';light.data.size=size;light.rotation_euler=(Vector((0,0,.7))-light.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES';scene.cycles.samples=16
scene.render.resolution_x=400;scene.render.resolution_y=400;scene.render.resolution_percentage=100
scene.world.color=(.15,.18,.16)
scene['instructions']='Edit ArmLeft, ArmRight and Body keyframes between named timeline markers. Run export-avatar-actions.py to update the app.'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'assets/blender/avatar-actions.blend'))
exec(compile(open(os.path.join(ROOT,'scripts/export-avatar-actions.py')).read(),'export-avatar-actions.py','exec'))
