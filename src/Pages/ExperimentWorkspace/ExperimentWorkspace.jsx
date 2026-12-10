import { useEffect, useMemo, useRef, useState } from 'react';
import { blendColors } from '../../assets/blendColors';
import './ExperimentWorkspace.css';

const DEFAULT_COLORS = ['#ff6b6b', '#ffd93d', '#4d96ff'];
const DEFAULT_DIMENSION = 12;
const DEFAULT_RUNS = 3;

const createGrid = (dimension) =>
  Array.from({ length: dimension }, () =>
    Array.from({ length: dimension }, () => ({
      color: null,
      drops: 0,
    }))
  );

const createRun = (id, dimension, colors) => ({
  id,
  dimension,
  colors,
  grid: createGrid(dimension),
  totalDrops: 0,
  maxDrops: 0,
  filledCells: 0,
  colorCounts: Object.fromEntries(colors.map((color) => [color, 0])),
  complete: false,
});

const paintOneDrop = (run) => {
  if (run.complete) return run;

  const row = Math.floor(Math.random() * run.dimension);
  const column = Math.floor(Math.random() * run.dimension);
  const color = run.colors[Math.floor(Math.random() * run.colors.length)];
  const currentCell = run.grid[row][column];
  const nextDrops = currentCell.drops + 1;
  const nextGrid = run.grid.map((gridRow, rowIndex) =>
    gridRow.map((cell, columnIndex) =>
      rowIndex === row && columnIndex === column
        ? {
            color: cell.color ? blendColors(cell.color, color) : color,
            drops: nextDrops,
          }
        : cell
    )
  );
  const filledCells = run.filledCells + (currentCell.color ? 0 : 1);
  const totalDrops = run.totalDrops + 1;
  const maxDrops = Math.max(run.maxDrops, nextDrops);

  return {
    ...run,
    grid: nextGrid,
    totalDrops,
    maxDrops,
    filledCells,
    colorCounts: {
      ...run.colorCounts,
      [color]: (run.colorCounts[color] || 0) + 1,
    },
  };
};

const formatNumber = (value) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(value);

function ExperimentWorkspace() {
  const [dimension, setDimension] = useState(DEFAULT_DIMENSION);
  const [runCount, setRunCount] = useState(DEFAULT_RUNS);
  const [colors, setColors] = useState(DEFAULT_COLORS);
  const [stopAtSecondDrop, setStopAtSecondDrop] = useState(false);
  const [speed, setSpeed] = useState(55);
  const [runs, setRuns] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startedAtRef = useRef(null);

  const totalCells = dimension * dimension;

  const summary = useMemo(() => {
    if (!runs.length) {
      return {
        averageDrops: 0,
        averageFilled: 0,
        averageMax: 0,
        completedRuns: 0,
      };
    }

    const completedRuns = runs.filter((run) => run.complete).length;
    return {
      averageDrops: runs.reduce((sum, run) => sum + run.totalDrops, 0) / runs.length,
      averageFilled:
        runs.reduce((sum, run) => sum + (run.filledCells / totalCells) * 100, 0) /
        runs.length,
      averageMax: runs.reduce((sum, run) => sum + run.maxDrops, 0) / runs.length,
      completedRuns,
    };
  }, [runs, totalCells]);

  const aggregateColors = useMemo(() => {
    const counts = Object.fromEntries(colors.map((color) => [color, 0]));
    runs.forEach((run) =>
      Object.entries(run.colorCounts).forEach(([color, count]) => {
        counts[color] = (counts[color] || 0) + count;
      })
    );
    return counts;
  }, [colors, runs]);

  useEffect(() => {
    if (!isRunning) return undefined;

    const timer = window.setInterval(() => {
      setRuns((currentRuns) => {
        const nextRuns = currentRuns.map((run) => {
          if (run.complete) return run;

          const nextRun = paintOneDrop(run);
          const reachedStop =
            nextRun.filledCells === totalCells ||
            (stopAtSecondDrop && nextRun.maxDrops >= 2);

          return reachedStop ? { ...nextRun, complete: true } : nextRun;
        });

        if (nextRuns.every((run) => run.complete)) {
          setIsRunning(false);
        }

        return nextRuns;
      });
    }, Math.max(12, speed));

    return () => window.clearInterval(timer);
  }, [isRunning, speed, stopAtSecondDrop, totalCells]);

  useEffect(() => {
    if (!isRunning || !startedAtRef.current) return undefined;

    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 250);

    return () => window.clearInterval(timer);
  }, [isRunning]);

  const startExperiment = () => {
    const nextRuns = Array.from({ length: runCount }, (_, index) =>
      createRun(index + 1, dimension, colors)
    );
    setRuns(nextRuns);
    setElapsedSeconds(0);
    startedAtRef.current = Date.now();
    setHasStarted(true);
    setIsRunning(true);
  };

  const resetExperiment = () => {
    setIsRunning(false);
    setHasStarted(false);
    setRuns([]);
    setElapsedSeconds(0);
    startedAtRef.current = null;
  };

  const updateColor = (index, color) => {
    setColors((currentColors) =>
      currentColors.map((currentColor, colorIndex) =>
        colorIndex === index ? color : currentColor
      )
    );
  };

  const addColor = () => {
    if (colors.length < 5) {
      setColors((currentColors) => [...currentColors, '#ffffff']);
    }
  };

  const removeColor = (index) => {
    if (colors.length > 2) {
      setColors((currentColors) =>
        currentColors.filter((_, colorIndex) => colorIndex !== index)
      );
    }
  };

  const aggregateTotal = Object.values(aggregateColors).reduce(
    (sum, count) => sum + count,
    0
  );
  const experimentStatus = isRunning
    ? 'Experiment running'
    : hasStarted && runs.every((run) => run.complete)
      ? 'Experiment complete'
      : hasStarted
        ? 'Experiment paused'
        : 'Ready to run';

  return (
    <div className="workspace">
      <header className="workspace-header">
        <a className="workspace-brand" href="/" aria-label="Artistic Uncertainty home">
          <span className="brand-glyph" aria-hidden="true">
            AU
          </span>
          <span>
            <strong>Artistic Uncertainty</strong>
            <small>Random painting experiment</small>
          </span>
        </a>
        <span className="workspace-status">
          <span className={isRunning ? 'status-dot is-live' : 'status-dot'} />
          {experimentStatus}
        </span>
      </header>

      <main className="workspace-main">
        <section className="workspace-intro">
          <div>
            <p className="section-label">Interactive probability lab</p>
            <h1>Watch randomness become <em>data.</em></h1>
          </div>
          <p>
            Configure a color experiment, run multiple grids in parallel, and compare
            how chance shapes each result.
          </p>
        </section>

        <div className="workspace-grid">
          <aside className="control-panel" aria-labelledby="controls-title">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">Experiment setup</p>
                <h2 id="controls-title">Controls</h2>
              </div>
              {hasStarted && (
                <button className="icon-button" type="button" onClick={resetExperiment}>
                  Reset
                </button>
              )}
            </div>

            <div className="control-group">
              <label htmlFor="dimension">Grid size</label>
              <div className="range-row">
                <input
                  id="dimension"
                  type="range"
                  min="5"
                  max="20"
                  value={dimension}
                  disabled={isRunning}
                  onChange={(event) => setDimension(Number(event.target.value))}
                />
                <output htmlFor="dimension">{dimension} × {dimension}</output>
              </div>
            </div>

            <div className="control-group">
              <label htmlFor="run-count">Number of runs</label>
              <div className="range-row">
                <input
                  id="run-count"
                  type="range"
                  min="1"
                  max="10"
                  value={runCount}
                  disabled={isRunning}
                  onChange={(event) => setRunCount(Number(event.target.value))}
                />
                <output htmlFor="run-count">{runCount}</output>
              </div>
            </div>

            <fieldset className="control-group">
              <legend>Paint colors</legend>
              <div className="color-controls">
                {colors.map((color, index) => (
                  <div className="color-control" key={`${index}-${color}`}>
                    <input
                      type="color"
                      value={color}
                      aria-label={`Paint color ${index + 1}`}
                      disabled={isRunning}
                      onChange={(event) => updateColor(index, event.target.value)}
                    />
                    <span>{color.toUpperCase()}</span>
                    {colors.length > 2 && (
                      <button
                        type="button"
                        aria-label={`Remove color ${index + 1}`}
                        disabled={isRunning}
                        onClick={() => removeColor(index)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                {colors.length < 5 && (
                  <button
                    className="add-color"
                    type="button"
                    disabled={isRunning}
                    onClick={addColor}
                  >
                    + Add color
                  </button>
                )}
              </div>
            </fieldset>

            <div className="control-group">
              <label htmlFor="speed">Animation speed</label>
              <div className="range-row">
                <input
                  id="speed"
                  type="range"
                  min="12"
                  max="180"
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value))}
                />
                <output htmlFor="speed">{speed} ms</output>
              </div>
            </div>

            <label className="checkbox-control">
              <input
                type="checkbox"
                checked={stopAtSecondDrop}
                disabled={isRunning}
                onChange={(event) => setStopAtSecondDrop(event.target.checked)}
              />
              <span>
                <strong>Stop at two drops</strong>
                <small>End each run when one square receives a second drop.</small>
              </span>
            </label>

            {!hasStarted ? (
              <button className="primary-button" type="button" onClick={startExperiment}>
                Run experiment <span aria-hidden="true">→</span>
              </button>
            ) : (
              <button
                className="primary-button"
                type="button"
                onClick={() => setIsRunning((current) => !current)}
              >
                {isRunning ? 'Pause experiment' : 'Resume experiment'}
                <span aria-hidden="true">{isRunning ? 'Ⅱ' : '→'}</span>
              </button>
            )}
          </aside>

          <section className="simulation-panel" aria-labelledby="simulation-title">
            <div className="panel-heading simulation-heading">
              <div>
                <p className="panel-kicker">Live canvas</p>
                <h2 id="simulation-title">Simulation</h2>
              </div>
              <div className="simulation-meta">
                <span>{elapsedSeconds}s elapsed</span>
                <span>{summary.completedRuns}/{runs.length || runCount} complete</span>
              </div>
            </div>

            {!hasStarted ? (
              <div className="empty-state">
                <div className="empty-grid" aria-hidden="true">
                  {Array.from({ length: 64 }, (_, index) => (
                    <span key={index} />
                  ))}
                </div>
                <h3>Your experiment starts here.</h3>
                <p>Choose your settings, then run the simulation to see the pattern emerge.</p>
              </div>
            ) : (
              <div className={`run-grid run-grid-${Math.min(runCount, 3)}`}>
                {runs.map((run) => {
                  const filledPercent = (run.filledCells / totalCells) * 100;
                  return (
                    <article className="run-card" key={run.id}>
                      <div className="run-card-heading">
                        <span>Run {run.id}</span>
                        <span>{run.complete ? 'Complete' : isRunning ? 'Painting' : 'Paused'}</span>
                      </div>
                      <div
                        className="paint-grid"
                        style={{
                          gridTemplateColumns: `repeat(${run.dimension}, 1fr)`,
                        }}
                        aria-label={`Run ${run.id}, ${filledPercent.toFixed(1)} percent filled`}
                      >
                        {run.grid.flat().map((cell, index) => (
                          <span
                            key={index}
                            className={cell.drops ? 'paint-cell has-paint' : 'paint-cell'}
                            style={{ backgroundColor: cell.color || undefined }}
                            title={cell.drops ? `${cell.drops} paint drops` : 'Unpainted'}
                          />
                        ))}
                      </div>
                      <div className="run-progress">
                        <span style={{ width: `${filledPercent}%` }} />
                      </div>
                      <div className="run-stats">
                        <span><strong>{formatNumber(filledPercent)}%</strong> filled</span>
                        <span><strong>{run.totalDrops}</strong> drops</span>
                        <span><strong>{run.maxDrops}</strong> max</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="results-panel" aria-labelledby="results-title">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">Experiment results</p>
                <h2 id="results-title">Overview</h2>
              </div>
            </div>

            <div className="metric-grid">
              <article className="metric-card">
                <span>Average drops</span>
                <strong>{formatNumber(summary.averageDrops)}</strong>
                <small>Across all runs</small>
              </article>
              <article className="metric-card">
                <span>Average filled</span>
                <strong>{formatNumber(summary.averageFilled)}%</strong>
                <small>Of total grid area</small>
              </article>
              <article className="metric-card">
                <span>Highest square</span>
                <strong>{formatNumber(summary.averageMax)}</strong>
                <small>Average max drops</small>
              </article>
              <article className="metric-card">
                <span>Completed</span>
                <strong>{summary.completedRuns}</strong>
                <small>Of {runs.length || runCount} runs</small>
              </article>
            </div>

            <section className="distribution" aria-labelledby="distribution-title">
              <div className="distribution-heading">
                <h3 id="distribution-title">Color distribution</h3>
                <span>{aggregateTotal} drops</span>
              </div>
              {colors.map((color) => {
                const percentage = aggregateTotal
                  ? (aggregateColors[color] / aggregateTotal) * 100
                  : 0;
                return (
                  <div className="distribution-row" key={color}>
                    <span className="distribution-label">
                      <i style={{ backgroundColor: color }} />
                      {color.toUpperCase()}
                    </span>
                    <div className="distribution-track">
                      <span style={{ width: `${percentage}%`, backgroundColor: color }} />
                    </div>
                    <strong>{formatNumber(percentage)}%</strong>
                  </div>
                );
              })}
            </section>

            <section className="run-summary" aria-labelledby="run-summary-title">
              <h3 id="run-summary-title">Run comparison</h3>
              {runs.length ? (
                <div className="summary-table">
                  <div className="summary-row summary-header">
                    <span>Run</span>
                    <span>Drops</span>
                    <span>Filled</span>
                    <span>Max</span>
                  </div>
                  {runs.map((run) => (
                    <div className="summary-row" key={run.id}>
                      <span>#{run.id}</span>
                      <span>{run.totalDrops}</span>
                      <span>{formatNumber((run.filledCells / totalCells) * 100)}%</span>
                      <span>{run.maxDrops}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="summary-empty">Run data will appear here.</p>
              )}
            </section>
          </aside>
        </div>
      </main>

      <footer className="workspace-footer">
        <p>Artistic Uncertainty · A visual experiment in probability.</p>
        <p>Each drop selects a random cell and color.</p>
      </footer>
    </div>
  );
}

export default ExperimentWorkspace;
