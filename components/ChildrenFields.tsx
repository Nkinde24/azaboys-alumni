"use client";

import { useState } from "react";

function initialRows(childrenText: string) {
  const names = childrenText
    .split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean);
  return names.length > 0 ? names : [""];
}

export function ChildrenFields({ childrenText = "" }: { childrenText?: string }) {
  const [rows, setRows] = useState(() => initialRows(childrenText));

  return (
    <div className="span-all children-fields">
      <div className="children-fields-head">
        <label className="form-label" htmlFor="child_name_0">
          Child names
        </label>
        <p className="help-note" style={{ margin: 0 }}>
          Optional. Add one name per field.
        </p>
      </div>
      <div className="children-list">
        {rows.map((name, index) => (
          <div key={index} className="children-row">
            <input
              className="form-control"
              id={index === 0 ? "child_name_0" : undefined}
              name="child_name"
              value={name}
              placeholder={`Child ${index + 1} name`}
              autoComplete="off"
              onChange={(event) => {
                const next = [...rows];
                next[index] = event.target.value;
                setRows(next);
              }}
            />
            {rows.length > 1 ? (
              <button
                type="button"
                className="btn btn-sm btn-outline children-remove"
                aria-label={`Remove child ${index + 1}`}
                onClick={() => setRows(rows.filter((_, rowIndex) => rowIndex !== index))}
              >
                Remove
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-sm btn-outline"
        onClick={() => setRows([...rows, ""])}
      >
        Add child
      </button>
    </div>
  );
}
