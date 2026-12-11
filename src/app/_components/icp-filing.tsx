export const ICP_FILING = "苏ICP备2022009046号";
export const POLICE_FILING = "苏公网安备32050602014970号";
const POLICE_FILING_CODE = "32050602014970";

const defaultClassName = "text-xs text-fg-grey-700 hover:text-fg-black";

export function IcpFiling({ className }: { className?: string }) {
  return (
    <>
      <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" className={className ?? defaultClassName}>
        {ICP_FILING}
      </a>
      <a
        href={`https://beian.mps.gov.cn/#/query/webSearch?code=${POLICE_FILING_CODE}`}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1 ${className ?? defaultClassName}`}
      >
        <img src="/police-filing.png" alt="" width={14} height={15} className="shrink-0" />
        {POLICE_FILING}
      </a>
    </>
  );
}
