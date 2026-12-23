export function ModelMark({ index, monochrome = false }: { index: number; monochrome?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    {index === 0 ? <g className={monochrome ? undefined : "text-orange-600"}>
      {Array.from({length: 12}, (_, i) => <path key={i} d={i%3 ? "M10 10L11 2" : "M10 10V3"} transform={`rotate(${30*i} 10 10)`}/>)}
    </g> : index === 1 ? <g strokeWidth="1.2">
      {Array.from({length: 6}, (_, i) => <path key={i} d="M7 8.3V5A4.6 4.6 0 0 1 15 4.5L15 11L10 14" transform={`rotate(${60*i} 10 10)`}/>)}
    </g> : index === 2 ? <path className={monochrome ? undefined : "text-fg-violet-500"} stroke="none" fill="currentColor" d="M10 0Q10 10 20 10Q10 10 10 20Q10 10 0 10Q10 10 10 0"/>
      : <path d="M3.8 12A6.5 6.5 0 0 1 12 3.8M16.2 8A6.5 6.5 0 0 1 8 16.2M2 18L18 2"/>}
  </svg>;
}
