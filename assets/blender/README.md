# Editable avatar gestures

`avatar-actions.blend` was created with Blender 4.5.9 LTS. It contains an avatar preview, camera and lights, and five named timeline ranges: wave, coffee, highfive, clap and hit. Sit/stand and walking remain procedural in the app.

Open the file in Blender. Select ArmLeft, ArmRight or Body and edit their rotation/location keyframes in the Dope Sheet or Graph Editor. The `*_start` and `*_end` markers define each gesture's exported range. Local coordinates use the web avatar's Y-up convention; the Preview_Y_up parent rotates the preview into Blender's Z-up space.

After saving your edits, export from the project root:

```sh
/path/to/Blender --background assets/blender/avatar-actions.blend --python scripts/export-avatar-actions.py
```

The exporter samples Blender-evaluated keyframes at 30 FPS into `public/animations/gestures.js`. The browser interpolates those samples on the existing avatar pivots. The .blend is an authoring file, not a runtime download. Preserve the object and marker names. The coffee mug and the recipient's brief head-duck reaction are procedural props/effects in the runtime.

`build-avatar-actions.py` regenerates the original source file and exports; running it overwrites your edited Blender file, so use the exporter alone for future edits.

## Reference-inspired office character

`office-character.blend` is the editable Blender 4.5.9 model based on the supplied character sheet: brown curls, expressive face, white T-shirt, blue jeans and trainers. It is a lightweight stylized recreation, with mesh details rather than photographic fabric textures. `office-character-preview.png` is the studio render.

The character uses a rigid joint hierarchy (shoulders, hips and knees), not a skinned armature. Select the named joint empties to pose it. The browser applies the existing gesture samples to these joints; walking and sitting remain procedural. Geometry and static materials are shared by visitors, while the `Shirt` material is cloned per visitor for independent color selection.

To export manual edits without overwriting the Blender source:

```sh
/path/to/Blender --background assets/blender/office-character.blend --python scripts/export-office-character.py
```

Keep the `OfficeCharacter`, `Body`, `ArmLeft`, `ArmRight`, `LegLeft`, `LegRight`, `KneeLeft`, `KneeRight`, `Body_Shirt` and `Shirt` names. Model in Blender Z-up, facing -Y; GLB exports as Y-up, facing +Z. Keep the feet at ground level. Studio lights, camera and floor are excluded from export, and preview joint rotations are reset for the runtime rest pose. The app loads `public/models/office-character.glb` once before creating players.

`build-office-character.py` rebuilds the source, GLB and studio preview from scratch. It **overwrites manual model edits**; use the export-only script for normal editing.
