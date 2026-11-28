import type { HTMLAttributes, ReactNode } from 'react';

interface SlotRootProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'aria-hidden' | 'aria-label'> {
  preview: boolean;
  label: string;
  onTap: () => void;
  children: ReactNode;
}

export const SlotRoot = ({ preview, label, onTap, children, style, ...rest }: SlotRootProps) =>
  preview ? (
    <span {...rest} style={{ ...style, alignContent: 'center' }} aria-hidden>
      {children}
    </span>
  ) : (
    <button type="button" {...rest} style={style} aria-label={label} onClick={onTap}>
      {children}
    </button>
  );
