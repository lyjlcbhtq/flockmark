export const species = ['Adelie', 'Chinstrap', 'Gentoo'];
export const pretty = {Adelie:'Adélie', Chinstrap:'Chinstrap', Gentoo:'Gentoo'};

export function parseCSV(csv) {
  return csv.trim().split(/\r?\n/).slice(1).flatMap((line, index) => {
    const [kind, island, length, depth, , , , year] = line.split(',');
    if (length === 'NA' || depth === 'NA') return [];
    return [{id:index + 1, kind, island, x:Number(length), y:Number(depth), year:Number(year)}];
  });
}

export function makeLab(rows) {
  const pool = rows.filter(p => p.year < 2009);
  const audit = rows.filter(p => p.year === 2009);
  const scales = ['x','y'].map(key => {
    const avg = pool.reduce((s,p) => s + p[key],0) / pool.length;
    return Math.sqrt(pool.reduce((s,p) => s + (p[key]-avg)**2,0) / pool.length);
  });
  const distance = (a,b) => Math.hypot((a.x-b.x)/scales[0],(a.y-b.y)/scales[1]);
  const seeds = [pool.find(p=>p.kind==='Adelie'),pool.find(p=>p.kind==='Gentoo')];
  // A fixed local-density term prevents isolated outliers from monopolizing the queue.
  const density = new Map(pool.map(p => {
    const distances=pool.filter(q=>p!==q).map(q=>distance(p,q)).sort((a,b)=>a-b);
    return [p.id,distances[8]];
  }));
  function predict(row,labels) {
    return labels.reduce((best,p)=>distance(row,p)<distance(row,best)?p:best);
  }
  function recommend(labels) {
    const ids = new Set(labels.map(p=>p.id));
    let best = null, bestScore = -Infinity;
    for (const p of pool) {
      if (ids.has(p.id)) continue;
      const score = distance(p,predict(p,labels)) / (0.75+density.get(p.id));
      if (score>bestScore) {best=p;bestScore=score;}
    }
    return best;
  }
  function evaluate(labels) {
    const matrix = species.map(()=>[0,0,0]);
    for(const p of audit) matrix[species.indexOf(p.kind)][species.indexOf(predict(p,labels).kind)]++;
    return {matrix,correct:matrix.reduce((s,r,i)=>s+r[i],0),total:audit.length};
  }
  return {pool,audit,seeds,distance,predict,recommend,evaluate};
}
