// Hide the complete tree when the player walks beneath its crown.
// Rechecking every frame restores the tree as soon as the player moves away.
export function updateTreeVisibility(trees,position){
  for(const tree of trees){
    const dx=position.x-tree.x,dz=position.z-tree.z;
    tree.group.visible=dx*dx+dz*dz>tree.radius*tree.radius;
  }
}

export function visibleOccluders(occluders){
  return occluders.filter(o=>{
    if(!o.visible)return false;
    for(let parent=o.parent;parent;parent=parent.parent)if(!parent.visible)return false;
    return true;
  });
}
