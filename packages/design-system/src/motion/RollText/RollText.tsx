/**
 * hover 시 글자가 위로 롤링되며 교체되는 텍스트. 순수 CSS.
 * 부모에 `group` 클래스가 있어야 동작합니다. `hover`로 교체 문구를 따로 줄 수 있습니다.
 */
export function RollText({
  children,
  hover,
  className = "",
}: {
  children: React.ReactNode;
  hover?: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`sj-roll-text ${className}`}>
      <span className="sj-roll-text__base">{children}</span>
      <span aria-hidden="true" className="sj-roll-text__alternate">
        {hover ?? children}
      </span>
    </span>
  );
}
