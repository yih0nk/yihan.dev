MAFFT is one of the standard tools for multiple sequence alignment. Give it thousands of DNA, RNA or protein sequences and it lines them up so related positions share a column. fast-mafft is MAFFT v7.526 with its default mode, FFT-NS-2, made 10.1 to 43.9 times faster on 32 cores. Only that mode is optimized. It is a modified copy of MAFFT, and you run it the same way.

I built it for the bonus project in CSCI 270, USC's algorithms class. It is now [NuMAFFT](https://github.com/BioCode-Commons/NuMAFFT), part of [BioCode Commons](https://biocode-commons.github.io/), a project my professor started to improve widely used bioinformatics software. I maintain NuMAFFT.

## The target | The target

The bonus was open: pick a widely used program and beat it on a standard benchmark. I picked MAFFT. The target was to make it at least 6 times faster on a 32-core machine with 64 GB of memory, on large datasets that weren't announced in advance, against MAFFT compiled with aggressive optimization flags. And the output had to be byte-identical.

That last rule decided how every change was made. Alignment code does a lot of floating-point arithmetic, and a floating-point sum can change in its last digit if you add the terms in a different order. One changed digit can flip a tie, and one flipped tie changes the alignment. So every floating-point value had to come from the same operations in the same order as the original. Integer sums could be reordered freely. Each new kernel also has a self-check that compares its result bit for bit against the original code.

## Each stage | Making each stage faster

I profiled the original on 5,000 sequences with 10 threads.

| stage | share of the run |
| progressive alignment | 46% |
| distances from the first alignment | 39% |
| 6-mer distances | 10% |
| code that runs on one core | 5.5% |
^ MAFFT v7.526, FFT-NS-2, 5,000 simulated sequences, 10 threads.

No single loop held most of the time, so every stage had to get faster.

The first step counts the 6-letter words two sequences share, which is a sum of minimums. A minimum can be rewritten as min(a, b) = (a + b − |a − b|) / 2, and summing |a − b| over a row of bytes is a single CPU instruction. That replaced a walk through a lookup table. On my laptop the DNA kernel went from 2,214 to 20 nanoseconds per pair of sequences.

The guide tree is built by merging the two closest clusters over and over, then rescanning a row of distances to find the merged cluster's new nearest neighbour. Each node now remembers its 16 smallest distances and a bound. When the best of the 16 is under the bound it is provably the true nearest and the full rescan is skipped. That covers 95 to 97% of rescans on the largest protein set, where each tree went from 122 seconds to under 10.

The alignment itself fills a table one row at a time. I rewrote the row loop with no branches and vectorized it across cells with AVX2.

The first run on the cluster gave 2.9× on a dataset where the build on my laptop had pointed to nearly 5× on the alignment passes. The cluster compiles with gcc, and gcc had turned my branch-free selects back into branches. I rewrote the kernels in a form gcc keeps as straight-line code.

## Threads | Threads above 20,000 sequences

MAFFT's source has this line:

```
if( njob > 20000 ) nthreadtb = 0;
```
^ `disttbfast.c`, MAFFT v7.526. Above 20,000 sequences both alignment passes run on one core, whatever `--thread` says.

That cutoff is gone. Merges are ordered by how much later work depends on them, and idle threads help with the large tables near the root of the tree.

Better scheduling was worth 15 to 25%. The trees for these datasets only let about 7 to 15 merges run at the same time on average, so most of the speed had to come from the kernels.

Reordering the merges broke identity at first. MAFFT switches to a memory-saving algorithm once an alignment passes 30,000 columns, and running merges in a new order made that switch happen at a different step. There were also two threading bugs: a deadlock from taking two locks in opposite orders, which hung 2 runs in 5, and a race that showed up once in about 110 runs.

The same 30,000-column mark is where the one exception to identical output is, and it comes from MAFFT. When an alignment grows past 30,000 columns in the middle of a pass and more than one thread is running, the original's own output depends on thread timing. On 2,000 SARS-CoV-2 genomes, fast-mafft printed MAFFT's usual output in 11 of 16 runs. With one thread it is always identical.

## Results | Results

On USC's CARC cluster (32-core AMD EPYC, 64 GB), against MAFFT built with `-O3 -march=native -flto`, fast-mafft ran 10.1× to 43.9× faster on average across 12 datasets of up to 93,681 sequences. Its slowest single run was 9.98× faster. The largest RNA set, 50,000 sequences, went from 42 minutes to 72 seconds. Output was byte-identical in all 36 timed runs and on all 386 BAliBASE cases.

{fig:bars}
