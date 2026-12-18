/* Geometria do conjunto em pixels reais. Cada formato mantém seu próprio layout.
 * x/y: canto superior esquerdo; scale: percentual; direction: row ou column. */
window.PaidMediaLayout = {
  resolve(format,board){return board.presetPack?window.PAID_MEDIA_PRESETS.getFormat(format.id,board.presetPack):format},
  presetCount(board) {
    return window.PAID_MEDIA_PRESETS.packs.find(pack => pack.id === board.presetPack)?.count || 1;
  },
  get(format, board) {
    format = this.resolve(format, board);
    const rows = format.direction === 'row' ? 1 : this.presetCount(board);
    return {productsPerRow:0, cardHeight:format.panel.height / rows, direction:format.direction,
      x:format.panel.x, y:format.panel.y, scale:100, ...board.layout};
  },
  columns(layout, count) {
    return layout.productsPerRow > 0 ? Math.min(layout.productsPerRow, count)
      : layout.direction === 'row' ? count : 1;
  },
  frame(format, board, count = this.presetCount(board)) {
    format = this.resolve(format, board);
    const l = this.get(format, board);
    const width = format.panel[l.direction === format.direction ? 'width' : 'height'];
    const rows = Math.ceil(count / this.columns(l, count));
    return {x:l.x, y:l.y, width:width*l.scale/100, height:rows*l.cardHeight*l.scale/100, direction:l.direction};
  },
  slots(format, board, count) {
    const panel = this.frame(format, board, count);
    const columns = this.columns(this.get(format, board), count);
    const width = panel.width / columns;
    const height = panel.height / Math.ceil(count / columns);
    return Array.from({length: count}, (_, index) => ({
      x: panel.x + (index % columns) * width,
      y: panel.y + Math.floor(index / columns) * height,
      width, height,
    }));
  },
  apply(format,board,count,patch){
    format=this.resolve(format,board);const old=this.get(format,board),before=this.slots(format,board,count),oldFrame=this.frame(format,board,count);
    const next={...old,...patch};
    if(!Number.isFinite(next.cardHeight)||next.cardHeight<=0)return false;
    if(!['row','column'].includes(next.direction)||!Number.isFinite(next.x)||!Number.isFinite(next.y)||!Number.isFinite(next.scale)||next.scale<10||next.scale>200)return false;
    if(next.direction!==old.direction){
      const swap=next.direction!==format.direction,w=format.panel[swap?'height':'width'],h=next.cardHeight*Math.ceil(count/this.columns(next,count));
      next.scale=Math.min(next.scale,100*format.width/w,100*format.height/h);
      next.x=Math.max(0,Math.min(format.width-w*next.scale/100,oldFrame.x+oldFrame.width/2-w*next.scale/200));
      next.y=Math.max(0,Math.min(format.height-h*next.scale/100,oldFrame.y+oldFrame.height/2-h*next.scale/200));
    }
    board.layout=next;const after=this.slots(format,board,count);
    for (const node of board.nodes) {
      const a = before[node.slot], b = after[node.slot];
      if (!a || !b) continue;
      const sx = b.width / a.width, sy = b.height / a.height;
      node.x = b.x + (node.x - a.x) * sx;
      node.y = b.y + (node.y - a.y) * sy;
      node.width *= sx;
      node.height *= sy;
      if (node.wrapWidth) node.wrapWidth *= sx;
      if (node.maxTextHeight) node.maxTextHeight *= sy;
      if (node.flowOffsetY) node.flowOffsetY *= sy;
      if (node.manualOffsetY) node.manualOffsetY *= sy;
      if (node.fontSize)
        node.fontSize *= Math.min(b.width / 629, b.height / 377) / Math.min(a.width / 629, a.height / 377);
    }
    return true;
  }
};
