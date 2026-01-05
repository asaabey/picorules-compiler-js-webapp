'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Info, ExternalLink, Package } from 'lucide-react';
import buildVersion from '../../build-version.json';

// Package versions - these match the versions in package.json
const packages = [
  {
    name: 'picorules-compiler-js-core',
    version: '1.0.7',
    description: 'Core compiler that transforms Picorules DSL to SQL',
    npmUrl: 'https://www.npmjs.com/package/picorules-compiler-js-core',
  },
  {
    name: 'picorules-compiler-js-eadv-mocker',
    version: '0.1.1',
    description: 'Generates mock EADV data for testing ruleblocks',
    npmUrl: 'https://www.npmjs.com/package/picorules-compiler-js-eadv-mocker',
  },
  {
    name: 'picorules-compiler-js-db-manager',
    version: '0.1.0',
    description: 'Database management utilities for Picorules',
    npmUrl: 'https://www.npmjs.com/package/picorules-compiler-js-db-manager',
  },
];

export function AboutDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" title="About Picorules Studio">
          <Info className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            About Picorules Studio
          </DialogTitle>
          <DialogDescription>
            A web-based IDE for authoring and testing Picorules clinical decision support logic.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">
            Build: {buildVersion.year}-{String(buildVersion.month).padStart(2, '0')}-{buildVersion.build}
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-medium">Package Dependencies</h4>
            <div className="space-y-2">
              {packages.map((pkg) => (
                <div
                  key={pkg.name}
                  className="rounded-md border p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs">{pkg.name}</span>
                    <span className="text-xs text-muted-foreground">v{pkg.version}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{pkg.description}</p>
                  <a
                    href={pkg.npmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    View on npm
                  </a>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-xs text-muted-foreground">
              Picorules is a domain-specific language for clinical decision support that compiles to SQL for querying EADV clinical data models.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
