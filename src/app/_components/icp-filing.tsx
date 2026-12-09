export const ICP_FILING = "苏ICP备2022009046号";

export function IcpFiling({ className }: { className?: string }) {
  return (
    <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer" className={className ?? "text-xs text-fg-grey-700 hover:text-fg-black"}>
      {ICP_FILING}
    </a>
  );
}
