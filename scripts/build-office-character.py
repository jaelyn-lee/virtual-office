"""Blender 4.5: rebuild the reference-inspired office character and browser GLB."""
import bpy, math, random
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1]
random.seed(12)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def xyz(p): return (p[0],-p[2],p[1])
def material(name, rgb, rough=.65):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*rgb,1); p.inputs['Roughness'].default_value=rough
    return m
skin=material('Peach skin',(.86,.43,.23)); blush=material('Ear and nose',(.9,.32,.17))
hair=material('Chocolate curls',(.075,.030,.014)); white=material('Shirt',(.92,.92,.88))
denim=material('Blue denim',(.065,.18,.34)); cuff=material('Rolled denim',(.20,.32,.47)); stitch=material('Golden stitching',(.54,.32,.12))
sneaker=material('Sneaker canvas',(.8,.81,.8)); sole=material('Soles and laces',(.96,.95,.91))
eye=material('Eye whites',(.98,.97,.94),.25); iris=material('Brown iris',(.09,.036,.013),.25); pupil=material('Pupil',(.009,.006,.005),.2); mouth=material('Smile',(.27,.045,.017))
def empty(name,pos,parent=None):
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o); o.location=xyz(pos); o.parent=parent; return o
root=empty('OfficeCharacter',(0,0,0)); body=empty('Body',(0,0,0),root)
def ell(name,pos,scale,mat,parent=body,segments=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=xyz(pos)); o=bpy.context.object; o.name=name; o.scale=(scale[0],scale[2],scale[1]); o.parent=parent
    o.data.materials.append(mat)
    for p in o.data.polygons:p.use_smooth=True
    return o
def line(name,points,radius,mat,parent=body):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.resolution_u=2; c.bevel_depth=radius; c.bevel_resolution=2
    s=c.splines.new('POLY'); s.points.add(len(points)-1)
    for p,v in zip(s.points,points):p.co=(*xyz(v),1)
    o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(mat);return o
def ring(name,cx,cy,cz,rx,rz,r,mat,parent=body):
    return line(name,[(cx+rx*math.cos(i*math.tau/40),cy,cz+rz*math.sin(i*math.tau/40)) for i in range(41)],r,mat,parent)
def profile(name,rings,mat,parent):
    verts=[]; faces=[]; n=24
    for y,rx,rz in rings:
        verts.extend([xyz((rx*math.cos(i*math.tau/n),y,rz*math.sin(i*math.tau/n))) for i in range(n)])
    for j in range(len(rings)-1):
        for i in range(n): a=j*n+i;b=j*n+(i+1)%n;faces.append((a,a+n,b+n,b))
    faces.extend([tuple(range(n)),tuple((len(rings)-1)*n+i for i in reversed(range(n)))])
    if rings[-1][0] < rings[0][0]: faces=[tuple(reversed(f)) for f in faces]
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(o);o.parent=parent;o.data.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=True
    return o
# Soft shirt silhouette with hem and neckline.
profile('T-shirt',[(.57,.18,.105),(.59,.19,.115),(.66,.185,.116),(.8,.175,.108),(.91,.18,.10),(.95,.13,.085),(.96,.075,.065)],white,body)
ring('Shirt hem',0,.592,0,.189,.114,.009,white)
ell('Neck',(0,1.005,0),(.073,.10,.065),skin)
ring('Neckline',0,.967,0,.082,.072,.012,white)
ell('Head',(0,1.23,0),(.263,.265,.224),skin,segments=32,rings=20)
for s in [-1,1]:
    ell('Ear',(s*.256,1.206,0),(.058,.077,.039),skin)
    ell('Ear inset',(s*.275,1.207,.031),(.025,.044,.012),blush)
    ell('Eye white',(s*.094,1.261,.199),(.052,.065,.028),eye,segments=24,rings=16)
    ell('Iris',(s*.094,1.257,.224),(.032,.044,.014),iris,segments=20,rings=12)
    ell('Pupil',(s*.094,1.257,.236),(.020,.031,.006),pupil)
    ell('Eye sparkle',(s*.094-.009,1.276,.241),(.010,.013,.005),eye)
    line('Brow',[(s*.094+x,1.342+.012*math.sin(i*math.pi/12),.196) for i,x in enumerate([-.034+i*.068/12 for i in range(13)])],.009,hair)
ell('Nose',(0,1.206,.225),(.028,.025,.028),blush)
line('Happy smile',[(x,1.143+.018*(x/.057)**2,.219-.010*(x/.057)**2) for x in [-.057+i*.114/24 for i in range(25)]],.0045,mouth)
# Overlapping curls: top, temples and back; front stays clear below the fringe.
ell('Hair cap',(0,1.35,-.043),(.272,.24,.215),hair,segments=24,rings=16)
for row,(y,rad,count) in enumerate([(1.16,.226,11),(1.28,.267,14),(1.40,.255,13),(1.49,.18,9)]):
    for i in range(count):
        a=math.tau*i/count+row*.24; x=rad*math.cos(a);z=rad*.83*math.sin(a)-.035
        if z>.045 and y<1.39:continue
        o=ell('Curl',(x,y+random.uniform(-.018,.018),z),(.075+random.random()*.015,.086,.069),hair)
        o.rotation_euler[1]=random.uniform(-.65,.65)
for x,y,z,s in [(-.19,1.40,.13,.075),(-.105,1.455,.17,.084),(.005,1.445,.19,.083),(.11,1.44,.17,.085),(.195,1.39,.12,.072),(0,1.535,-.01,.09)]:
    o=ell('Fringe',(x,y,z),(s,s*1.25,s*.72),hair);o.rotation_euler[1]=-.35
# Articulated arms, hands and individual rounded fingers.
for side,s in [('Left',-1),('Right',1)]:
    arm=empty('Arm'+side,(s*.205,.902,0),body)
    ell('Sleeve',(s*.018,-.035,0),(.077,.085,.079),white,arm)
    ring('Sleeve seam',s*.023,-.095,0,.070,.070,.008,white,arm)
    ell('Upper arm',(s*.025,-.145,0),(.055,.10,.055),skin,arm)
    ell('Forearm',(s*.03,-.245,.006),(.048,.10,.048),skin,arm)
    ell('Palm',(s*.032,-.325,.012),(.052,.061,.028),skin,arm)
    for i in range(4):
        x=s*.032+(i-1.5)*.024
        ell('Finger',(x,-.375+abs(i-1.5)*.006,.018),(.013,.043-abs(i-1.5)*.005,.015),skin,arm,12,8)
    o=ell('Thumb',(-s*.022,-.332,.026),(.021,.041,.021),skin,arm);o.rotation_euler[1]=s*.4
    leg=empty('Leg'+side,(s*.096,.57,0),root)
    profile('Jeans thigh',[(.014,.095,.103),(-.03,.094,.105),(-.16,.083,.084),(-.25,.078,.076)],denim,leg)
    knee=empty('Knee'+side,(0,-.235,0),leg)
    profile('Jeans calf',[(.018,.079,.078),(-.09,.074,.075),(-.20,.071,.072),(-.23,.071,.073)],denim,knee)
    profile('Rolled cuff',[(-.196,.077,.078),(-.203,.080,.080),(-.24,.08,.08),(-.248,.075,.076)],cuff,knee)
    line('Outer seam',[(s*.085,-.02,0),(s*.082,-.12,0),(s*.078,-.23,0)],.0025,stitch,leg)
    line('Calf seam',[(s*.078,0,0),(s*.073,-.10,0),(s*.073,-.237,0)],.0025,stitch,knee)
    line('Back pocket',[(-.055,-.036,-.100),(-.05,-.12,-.091),(0,-.14,-.091),(.05,-.12,-.091),(.055,-.036,-.100),(-.055,-.036,-.100)],.0028,stitch,leg)
    ell('Shoe upper',(0,-.278,.034),(.084,.065,.126),sneaker,knee)
    profile('Shoe sole',[(-.329,.086,.139),(-.315,.090,.142),(-.292,.09,.139)],sole,knee).location=xyz((0,0,.035))
    ell('Toe cap',(0,-.285,.112),(.081,.046,.062),sole,knee)
    for j in range(3):line('Shoelace',[(-.043,-.235-j*.006,.026+j*.025),(0,-.227-j*.006,.03+j*.025),(.043,-.235-j*.006,.026+j*.025)],.005,sole,knee)
# Merge by joint and material to keep draw calls bounded; all meshes remain editable in Blender.
for o in list(bpy.context.scene.objects):
    if o.type=='CURVE':
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH')
groups={}
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':groups.setdefault((o.parent,o.data.materials[0]),[]).append(o)
for (parent,mat),objects in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();bpy.context.object.name=parent.name+'_'+mat.name
out=ROOT/'public/models';out.mkdir(exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(out/'office-character.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=True)
# Studio preview, excluded from GLB. Slight A-pose for a clear silhouette.
bpy.data.objects['ArmLeft'].rotation_euler[1]=.20
bpy.data.objects['ArmRight'].rotation_euler[1]=-.20
bpy.ops.mesh.primitive_plane_add(size=200);floor=bpy.context.object;floor.name='Studio floor';floor.data.materials.append(material('Studio',(.78,.78,.75)))
bpy.ops.object.camera_add(location=(2.5,-5.8,2.5));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,.83))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=2.05;bpy.context.scene.camera=cam
for pos,power,size in [(( -3,-4,5),450,4),((3,-2,3),300,3),((1,3,4),500,3)]:
    bpy.ops.object.light_add(type='AREA',location=pos);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector((0,0,.8))-o.location).to_track_quat('-Z','Y').to_euler()
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=32;s.world.color=(.3,.3,.3);s.render.resolution_x=800;s.render.resolution_y=900;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX'
assets=ROOT/'assets/blender';assets.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(assets/'office-character.blend'))
s.render.filepath=str(assets/'office-character-preview.png');bpy.ops.render.render(write_still=True)
