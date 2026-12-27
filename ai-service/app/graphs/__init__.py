"""The order of the work, drawn as graphs.

LangGraph runs a graph in steps. Jobs in the same step run together, and the next
step begins only when all of them are done. A chain of several jobs therefore gets
a graph of its own. Otherwise its second job would wait for every other chain.
"""
