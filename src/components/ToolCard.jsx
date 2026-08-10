import { Link } from 'react-router-dom';
import styles from './ToolCard.module.css';

export default function ToolCard({ icon, title, description, to, tags = [], meta, variant = 'default' }) {
  return (
    <Link to={to} className={styles.card} data-variant={variant}>
      <div className={styles.core} data-symbol={icon}>
        <div className={styles.cardTop}>
          <div className={styles.icon}>{icon}</div>
          {meta && <span className={styles.meta}>{meta}</span>}
        </div>
        <div className={styles.copy}>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.desc}>{description}</p>
        </div>
        {tags.length > 0 && (
          <div className={styles.tags}>
            {tags.map((tag) => <span key={tag}>{tag}</span>)}
          </div>
        )}
        <span className={styles.arrow} aria-hidden="true"><i>↗</i></span>
      </div>
    </Link>
  );
}
