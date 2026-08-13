import { Blocks, Image, Layout, Sparkles, Type } from "lucide-react";

import { ProgressCategory } from "@/lib/types";

const iconMap = {
  Type,
  Image,
  Blocks,
  Layout,
  Sparkles,
};

export function CategoryCard({ category }: { category: ProgressCategory }) {
  const Icon = iconMap[category.icon as keyof typeof iconMap] ?? Sparkles;

  return (
    <article className="category-card">
      <div className="category-top">
        <div className="icon-badge">
          <Icon size={18} />
        </div>
        <div className="category-copy">
          <strong>{category.label}</strong>
          <span>{category.status}</span>
        </div>
        <span className="weight-pill">{category.weight}% weight</span>
      </div>

      <div style={{ marginTop: 16 }}>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${category.progress}%`, background: category.color }}
          />
        </div>
      </div>

      <div style={{ marginTop: 12 }} className="small-copy">
        {category.progress}% complete
      </div>
    </article>
  );
}

