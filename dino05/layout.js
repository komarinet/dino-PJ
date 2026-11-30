export function canPlay({width,height,screenWidth,screenHeight,segmented}) {
  if(width>=height||segmented) return true;
  const largeInnerScreen=screenWidth>=600 && screenWidth/Math.max(screenHeight,1)>=.62;
  return width>=540 && (width/Math.max(height,1)>=.62 || largeInnerScreen);
}
