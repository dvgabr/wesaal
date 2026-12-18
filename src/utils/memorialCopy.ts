/**
 * What a deletion actually takes with it, said plainly before it happens.
 * The numbers come from the live store, so the message never over-promises.
 */
export interface MemorialDataCounts {
  memories: number;
  letters: number;
  sadaqah: number;
  tasbih: number;
}

export function deletionMessage(name: string, counts: MemorialDataCounts): string {
  const parts: string[] = [];
  if (counts.memories > 0) parts.push(`${counts.memories} ${counts.memories === 1 ? 'ذكرى' : 'ذكريات'}`);
  if (counts.letters > 0) {
    parts.push(
      `${counts.letters} ${counts.letters === 1 ? 'رسالة لم تُرسَل' : 'رسائل لم تُرسَل'}`,
    );
  }
  if (counts.sadaqah > 0) {
    parts.push(`${counts.sadaqah} ${counts.sadaqah === 1 ? 'صدقة' : 'صدقات'}`);
  }
  if (counts.tasbih > 0) parts.push(`عدّاد التسبيح (${counts.tasbih})`);

  if (parts.length === 0) {
    return `سيتم حذف سجل «${name}». لا توجد ذكريات أو رسائل أو صدقات مسجّلة له. لا يمكن التراجع.`;
  }
  return `سيتم حذف سجل «${name}» مع ${parts.join('، ')}. لا يمكن التراجع.`;
}
