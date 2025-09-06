declare module 'papaparse' {
  interface ParseResult {
    data: any[];
    errors: any[];
    meta: any;
  }
  
  interface ParseOptions {
    header?: boolean;
    skipEmptyLines?: boolean;
    transformHeader?: (header: string) => string;
    complete?: (results: ParseResult) => void;
    error?: (error: any) => void;
  }
  
  const Papa: {
    parse: (file: File, options: ParseOptions) => void;
    unparse: (data: any[]) => string;
  };
  
  export = Papa;
}