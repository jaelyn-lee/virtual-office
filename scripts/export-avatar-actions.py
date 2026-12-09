"""Open the edited .blend then run this script to sample local keyframes for Three.js."""
import bpy,json,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
scene=bpy.context.scene;fps=scene.render.fps
clips={}
for name in ['wave','coffee','highfive','clap','hit']:
 start=scene.timeline_markers[name+'_start'].frame;end=scene.timeline_markers[name+'_end'].frame
 frames=[]
 for frame in range(start,end+1):
  scene.frame_set(frame)
  left=bpy.data.objects['ArmLeft'];right=bpy.data.objects['ArmRight'];body=bpy.data.objects['Body']
  frames.append([round(float(x),5) + 0.0 for x in [left.rotation_euler.x,left.rotation_euler.z,right.rotation_euler.x,right.rotation_euler.z,body.rotation_euler.x,right.location.y-.76,right.location.z]])
 clips[name]={'fps':fps,'duration':(end-start)/fps,'frames':frames}
path=os.path.join(ROOT,'public/animations/gestures.js')
with open(path,'w') as f:f.write('// Generated from assets/blender/avatar-actions.blend; edit in Blender and re-export.\nexport const gestures = '+json.dumps(clips,separators=(',',':'))+';\n')
scene.frame_set(1)
print('Exported gestures to',path)
