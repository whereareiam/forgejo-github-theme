// Command template-escape escapes templates the way Forgejo does and lists the escaping errors the theme adds.
//
// Forgejo renders its templates with Go's html/template, which escapes a template once for every context it is called
// from, such as HTML content or an attribute value, and refuses to render a page whose templates cannot be escaped.
// This loads template directories as layers, a later layer replacing a file of the same path as Forgejo's custom
// templates do, escapes every template as a page, and prints each escaping error, one per line. Functions are not
// checked or called: escaping needs only the templates' structure.
//
// Usage: go run . <Forgejo templates> <theme templates>...
//
// It prints and fails on the errors the theme's layers add to those of Forgejo's own templates.
package main

import (
	"errors"
	"fmt"
	htmltemplate "html/template"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"text/template/parse"
)

func main() {
	if len(os.Args) < 3 {
		fmt.Fprintln(os.Stderr, "usage: template-escape <Forgejo templates> <theme templates>...")
		os.Exit(2)
	}
	// Forgejo's own templates have escaping errors of their own, on pages it never renders; only new ones count.
	known := map[string]bool{}
	for _, message := range check(os.Args[1:2]) {
		known[message] = true
	}
	failed := false
	for _, message := range check(os.Args[1:]) {
		if !known[message] {
			fmt.Println(message)
			failed = true
		}
	}
	if failed {
		os.Exit(1)
	}
}

// check returns the escaping errors of the templates the layered directories make.
func check(directories []string) []string {
	files, err := layer(directories)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	// Forgejo renders pages and mails from two sets: the mails' templates are named below "mail/".
	pages, mails := map[string]string{}, map[string]string{}
	for name, path := range files {
		if mail, ok := strings.CutPrefix(name, "mail/"); ok {
			mails[mail] = path
		} else {
			pages[name] = path
		}
	}
	var messages []string
	for _, set := range []map[string]string{pages, mails} {
		root := htmltemplate.New("")
		for _, name := range sortedKeys(set) {
			if err := add(root, name, set[name]); err != nil {
				fmt.Fprintln(os.Stderr, err)
				os.Exit(2)
			}
		}
		messages = append(messages, escapingErrors(root, sortedKeys(set))...)
	}
	return messages
}

// layer maps each template name, its path below a directory without ".tmpl", to the file of the last layer that has it.
func layer(directories []string) (map[string]string, error) {
	files := map[string]string{}
	for _, directory := range directories {
		err := filepath.WalkDir(directory, func(path string, entry fs.DirEntry, err error) error {
			if err != nil || entry.IsDir() || !strings.HasSuffix(path, ".tmpl") {
				return err
			}
			relative, err := filepath.Rel(directory, path)
			if err != nil {
				return err
			}
			files[filepath.ToSlash(strings.TrimSuffix(relative, ".tmpl"))] = path
			return nil
		})
		if err != nil {
			return nil, err
		}
	}
	return files, nil
}

// add parses a file, and the templates it defines, without resolving functions.
func add(root *htmltemplate.Template, name, path string) error {
	text, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	tree := parse.New(name)
	tree.Mode = parse.SkipFuncCheck
	trees := map[string]*parse.Tree{}
	if _, err := tree.Parse(string(text), "{{", "}}", trees); err != nil {
		return fmt.Errorf("%s: %w", path, err)
	}
	for _, defined := range sortedKeys(trees) {
		if _, err := root.AddParseTree(defined, trees[defined]); err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
	}
	return nil
}

// escapingErrors runs every template as a page. html/template escapes it, and every template it calls in the context
// of the call, before executing; execution itself fails at once on the missing functions and data, which is ignored.
func escapingErrors(root *htmltemplate.Template, names []string) []string {
	seen := map[string]bool{}
	var messages []string
	for _, name := range names {
		page := root.Lookup(name)
		if page == nil {
			continue
		}
		message := escape(page)
		if message != "" && !seen[message] {
			seen[message] = true
			messages = append(messages, message)
		}
	}
	sort.Strings(messages)
	return messages
}

// escape returns the escaping error of a page, or "" when it escapes. Go's escaper can also panic on a template it
// cannot escape, which counts as an error too.
func escape(page *htmltemplate.Template) (message string) {
	defer func() {
		if recovered := recover(); recovered != nil {
			message = fmt.Sprintf("html/template:%s: the escaper panicked: %v", page.Name(), recovered)
		}
	}()
	var escaping *htmltemplate.Error
	if errors.As(page.Execute(io.Discard, nil), &escaping) {
		return escaping.Error()
	}
	return ""
}

func sortedKeys[V any](values map[string]V) []string {
	keys := make([]string, 0, len(values))
	for key := range values {
		keys = append(keys, key)
	}
	sort.Strings(keys)
	return keys
}
