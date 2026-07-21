import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type Key,
  type ReactNode,
} from "react";
import styles from "./VirtualizedList.module.css";

type VirtualizedListType<T> = {
  items: T[];
  renderItem: (item: T) => ReactNode;
  getKey: (item: T) => Key;
  overscan?: number;
  style?: CSSProperties;
};

export const VirtualizedList = <T,>({
  items,
  renderItem,
  getKey,
  overscan = 2,
  style,
}: VirtualizedListType<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRef = useRef<HTMLLIElement>(null);

  const [containerHeight, setContainerHeight] = useState(0);
  const [itemHeight, setItemHeight] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);

  useLayoutEffect(() => {
    const item = itemRef.current;
    const container = containerRef.current;

    if (!item) return;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      setItemHeight(item.getBoundingClientRect().height);
      setContainerHeight(container.getBoundingClientRect().height);
    });

    observer.observe(item);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    let frame: number | null = null;

    const handleScroll = () => {
      if (frame !== null) return;

      frame = requestAnimationFrame(() => {
        frame = null;
        setScrollTop(container.scrollTop);
      });
    };

    container.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      if (frame !== null) {
        cancelAnimationFrame(frame);
      }
      container.removeEventListener("scroll", handleScroll);
    };
  }, []);

  if (!items || items.length === 0) {
    return <ul />;
  }

  const itemsStart = scrollTop / (itemHeight || 1);

  const start = Math.max(0, Math.floor(itemsStart) - overscan);

  const end = Math.min(
    items.length,
    Math.ceil(itemsStart + containerHeight / (itemHeight || 1)) + overscan,
  );

  const visibleItems = items.slice(start, end);

  return (
    <div className={styles.wrapper}>
      <ul className={styles.invisible}>
        <li ref={itemRef}>{renderItem(items[0])}</li>
      </ul>

      <div ref={containerRef} className={styles.listContainer} style={style}>
        <div style={{ height: `${start * itemHeight}px` }}></div>

        <ul>
          {visibleItems.map((item) => (
            <li key={getKey(item)}>{renderItem(item)}</li>
          ))}
        </ul>

        <div
          style={{
            height: `${(items.length - end) * itemHeight}px`,
          }}
        ></div>
      </div>
    </div>
  );
};
