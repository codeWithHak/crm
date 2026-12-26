import type { ReactNode } from 'react';
import { Heading } from 'twenty-ui/primitives/typography';

type WidgetProps = {
  title: string;
  count?: number;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
};

// The same card as a widget on a Twenty dashboard.
export const Widget = ({
  title,
  count,
  aside,
  className = '',
  children,
}: WidgetProps) => (
  <section className={`widget ${className}`}>
    <div className="widget-header">
      <h2>{title}</h2>
      {count !== undefined && <span className="count">{count}</span>}
      {aside && <div className="aside">{aside}</div>}
    </div>
    {children}
  </section>
);

type NumberWidgetProps = { title: string; value: ReactNode; note?: string };

export const NumberWidget = ({ title, value, note }: NumberWidgetProps) => (
  <Widget title={title} className="number">
    <Heading level={3} size="xxl" className="number-value">
      {value}
    </Heading>
    {note && <div className="note">{note}</div>}
  </Widget>
);
