import React from 'react';

const NumberInput = React.forwardRef(({ className = '', onFocus, ...props }, ref) => {
  const handleFocus = (e) => {
    // Don't select all text on focus - let user edit naturally
    if (onFocus) {
      onFocus(e);
    }
  };

  return (
    <input
      ref={ref}
      type="number"
      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      onFocus={handleFocus}
      onClick={(e) => {
        // Prevent auto-select on click
        e.target.setSelectionRange(e.target.value.length, e.target.value.length);
      }}
      {...props}
    />
  );
});

NumberInput.displayName = 'NumberInput';

export { NumberInput };
