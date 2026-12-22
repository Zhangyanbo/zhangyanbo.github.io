Can we find a few quantities that describe intelligence across cells, animal groups and neural networks? I am looking for something like temperature in physics, a way to connect local interactions to the behavior of the whole.

## Collective intelligence

A school of fish can track a dark patch even when the light level at any one fish tells it little about which way to swim. What information passes between neighbors to make this possible?

In [diffusion evolution](https://proceedings.iclr.cc/paper_files/paper/2025/hash/ba5f1233efa77787ff9ec015877dbd1f-Abstract-Conference.html), individuals adjust their next move using the positions and fitness of their neighbors. The equations for the population reveal a link to the denoising steps of a diffusion model. I want to explore what happens when each unit in a network pursues its own reward. Which rules for exchanging signals make cooperation pay?

## Mathematical foundations of intelligence

An hour of television static is hard to predict and teaches us very little. Given a limited amount of time and computation, how much can a learner actually learn from an experience?

Michael Levin and I use [learnable novelty](https://openreview.net/forum?id=gXNJmkvOLi) to estimate how much structure a learner extracts from data. We tested this measure in cellular automata, visual representation learning and reinforcement learning. I am interested in how it relates to ideal prediction in algorithmic information theory as the computational budget grows.

## Testing ideas across diverse forms of intelligence

One way to compare two systems with very different internal representations is to have them play the same game. In [Language Game](https://arxiv.org/abs/2605.16321), we leave the internal dynamics of each system intact and train only linear input and output interfaces. The system answers an instruction through its actions.

This gives me a way to test both lines of research. I hope to extend these comparisons from simulated gene regulatory networks to groups of cells, studying how they coordinate and what they can learn from a new environment.
